import html
import json
import os
import smtplib
import urllib.request
from email.message import EmailMessage

from backend.config import settings
from backend.services.groq_client import groq_chat


def _fallback_welcome_copy(full_name: str) -> str:
    safe_name = (full_name or "Parent").strip() or "Parent"
    return (
        f"Welcome to skyB, {safe_name}! We are delighted to have you join our parenting community. "
        "From everyday organic essentials to developmental playtime favorites, skyB makes shopping "
        "for your little one simple, transparent, and joyful.\n\n"
        "Explore personalized child milestone sizing that grows with your child, stay prepared with our "
        "curated Newborn Checklist, and check clear product safety summaries on every item. Whenever you "
        "spot something your family loves, try our AI Bargain Bot to negotiate a fair parent-friendly deal!\n\n"
        "Thank you for choosing skyB—we are excited to support every milestone ahead."
    )


def generate_welcome_copy(full_name: str) -> str:
    """
    Generate a warm 2-3 paragraph welcome message for a newly registered parent
    using the shared Groq client, with a built-in fallback.
    """
    safe_name = (full_name or "Parent").strip() or "Parent"
    prompt = (
        f"Write a warm, friendly 2-3 paragraph welcome email body (plain text only, no subject line, "
        f"no markdown bullets) welcoming {safe_name} to the skyB parenting community. "
        "Naturally highlight these four features: child milestone sizing, the newborn checklist, "
        "product safety summaries, and the AI Bargain Bot. Keep it concise, parent-friendly, and upbeat."
    )

    content = groq_chat(
        [
            {
                "role": "system",
                "content": "You are a warm, helpful customer welcome writer for skyB, a kids and baby essentials store.",
            },
            {"role": "user", "content": prompt},
        ],
        temperature=0.7,
        max_tokens=350,
    )
    return content or _fallback_welcome_copy(full_name)


def send_welcome_email(to_email: str, full_name: str) -> bool:
    """
    Generate welcome copy via Groq (with fallback) and send a responsive HTML + plain-text
    welcome email via Resend HTTPS API (when RESEND_API_KEY is configured) or SMTP fallback.
    Logs [EMAIL-MOCK] and returns cleanly if unconfigured or when running under Pytest.
    """
    smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com").strip()
    smtp_port = int(os.getenv("SMTP_PORT", "587") or 587)
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_pass = os.getenv("SMTP_PASS", "").strip()
    smtp_from = os.getenv("SMTP_FROM", smtp_user or "noreply@skyb.demo").strip()
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000").strip().rstrip("/")
    resend_key = os.getenv("RESEND_API_KEY", settings.RESEND_API_KEY).strip()
    resend_from = (
        os.getenv("RESEND_FROM_EMAIL", settings.RESEND_FROM_EMAIL).strip()
        or "skyB <onboarding@resend.dev>"
    )

    # Never send real emails during automated Pytest runs
    if os.getenv("PYTEST_CURRENT_TEST"):
        print(f"[EMAIL-MOCK] To: {to_email}")
        return False

    if not resend_key and (not smtp_user or not smtp_pass):
        print(f"[EMAIL-MOCK] To: {to_email}")
        return False

    subject = f"Welcome to skyB, {full_name.strip() or 'Parent'}!"
    body_text = generate_welcome_copy(full_name)
    paragraphs_html = "".join(
        f'<p style="margin:0 0 16px 0;font-size:15px;line-height:1.65;color:#1e293b;">{html.escape(p.strip())}</p>'
        for p in body_text.split("\n\n")
        if p.strip()
    )

    html_content = f"""<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px;background-color:#eaf6fd;font-family:'Nunito',Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #c4e7ff;">
    <tr>
      <td style="background:#00668a;padding:28px 32px;text-align:center;">
        <h1 style="margin:0;font-size:26px;font-weight:800;color:#ffffff;letter-spacing:-0.5px;">Welcome to skyB!</h1>
        <p style="margin:6px 0 0 0;font-size:13px;color:#c4e7ff;font-weight:600;">Playful, Safe &amp; Smart Kids' Essentials</p>
      </td>
    </tr>
    <tr>
      <td style="padding:32px;">
        {paragraphs_html}
        <div style="text-align:center;margin:28px 0 8px 0;">
          <a href="{html.escape(frontend_url)}" style="display:inline-block;background:#fe7488;color:#ffffff;text-decoration:none;font-weight:800;font-size:15px;padding:14px 28px;border-radius:999px;box-shadow:0 4px 0 #730425;">
            Start Exploring skyB
          </a>
        </div>
      </td>
    </tr>
    <tr>
      <td style="background:#f8fafc;padding:18px 32px;text-align:center;border-top:1px solid #e2e8f0;">
        <p style="margin:0;font-size:12px;color:#64748b;">
          skyB Parenting Community · Child Milestone Sizing · Safety-Checked Essentials
        </p>
      </td>
    </tr>
  </table>
</body>
</html>"""

    # Primary: Resend HTTPS API (avoids outbound SMTP port blocks on Render)
    if resend_key:
        try:
            payload = {
                "from": resend_from,
                "to": [to_email],
                "subject": subject,
                "html": html_content,
            }
            req = urllib.request.Request(
                "https://api.resend.com/emails",
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Authorization": f"Bearer {resend_key}",
                    "Content-Type": "application/json",
                    "User-Agent": "SkyB-Kids-Store/1.0",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                resp.read()
            print(f"[EMAIL-RESEND-SENT] Welcome email delivered to {to_email}")
            return True
        except Exception as exc:
            print(f"[EMAIL-RESEND-ERROR] Failed to send welcome email to {to_email}: {exc}")
            if not smtp_user or not smtp_pass:
                return False

    # Fallback: SMTP STARTTLS
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = smtp_from
    msg["To"] = to_email
    msg.set_content(f"{body_text}\n\nExplore skyB: {frontend_url}")
    msg.add_alternative(html_content, subtype="html")

    try:
        with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(smtp_user, smtp_pass)
            server.send_message(msg)
        print(f"[EMAIL-SENT] Welcome email delivered to {to_email}")
        return True
    except Exception as exc:
        print(f"[EMAIL-ERROR] Failed to send welcome email to {to_email}: {exc}")
        return False
