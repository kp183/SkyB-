import base64
import json
import os
import re
import uuid
from datetime import datetime, timedelta
from io import BytesIO
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.db import get_db
from backend.models.bargain import BargainSession
from backend.models.order import Order
from backend.models.product import Product
from backend.models.user import User
from backend.schemas.product import ProductCreate
from backend.dependencies import require_admin_user, success_response
from backend.routers.orders import serialize_order
from backend.routers.products import create_product as create_catalog_product
from backend.services.groq_client import groq_chat

router = APIRouter(prefix="/admin", tags=["Admin"], dependencies=[Depends(require_admin_user)])


class OrderStatusUpdate(BaseModel):
    status: str


@router.get("/dashboard")
def get_dashboard_stats(db: Session = Depends(get_db)):
    """Admin summary statistics: total revenue, orders, low stock items, total customers."""
    total_revenue = (
        db.query(func.coalesce(func.sum(Order.total_amount), 0.0))
        .filter(Order.status.in_(["placed", "confirmed", "shipped", "delivered"]))
        .scalar()
    )
    total_orders = db.query(Order).count()
    low_stock_products = db.query(Product).filter(Product.stock_qty <= 5).all()
    total_customers = db.query(User).filter(User.role == "customer").count()

    return success_response({
        "total_revenue": float(total_revenue),
        "total_orders": total_orders,
        "total_customers": total_customers,
        "low_stock_count": len(low_stock_products),
        "low_stock_items": [
            {"id": p.id, "name": p.name, "stock_qty": p.stock_qty}
            for p in low_stock_products
        ],
    })


@router.get("/chart-data")
def get_admin_chart_data(
    days: int = Query(14, ge=1, le=30, description="Historical range in days (max 30)"),
    db: Session = Depends(get_db),
):
    """
    Returns historical daily revenue and order counts for the past `days` days.
    Zero-filled for days with no qualifying orders.
    Counts only orders with status: placed, confirmed, shipped, or delivered.
    """
    today = datetime.utcnow().date()
    start_date = today - timedelta(days=days - 1)

    daily_map = {}
    for i in range(days):
        d = start_date + timedelta(days=i)
        d_str = d.strftime("%Y-%m-%d")
        daily_map[d_str] = {"date": d_str, "revenue": 0.0, "order_count": 0}

    valid_statuses = ["placed", "confirmed", "shipped", "delivered"]
    orders = (
        db.query(Order)
        .filter(
            Order.status.in_(valid_statuses),
            Order.created_at >= datetime.combine(start_date, datetime.min.time()),
        )
        .all()
    )

    for o in orders:
        if o.created_at:
            d_str = o.created_at.date().strftime("%Y-%m-%d")
            if d_str in daily_map:
                daily_map[d_str]["revenue"] += float(o.total_amount)
                daily_map[d_str]["order_count"] += 1

    for row in daily_map.values():
        row["revenue"] = round(row["revenue"], 2)

    return success_response([daily_map[k] for k in sorted(daily_map.keys())])


@router.get("/orders")
def get_all_orders(
    order_status: Optional[str] = Query(None, alias="status", description="Filter by status"),
    db: Session = Depends(get_db),
):
    """Admin view of all customer orders, filterable by status."""
    query = db.query(Order)
    if order_status:
        query = query.filter(Order.status == order_status)
    orders = query.order_by(Order.created_at.desc()).all()
    return success_response([serialize_order(o) for o in orders])


@router.put("/orders/{id}/status")
def update_order_status(id: int, req: OrderStatusUpdate, db: Session = Depends(get_db)):
    """Admin update order status (placed -> confirmed -> shipped -> delivered, etc.)."""
    valid_statuses = [
        "pending_payment",
        "placed",
        "confirmed",
        "shipped",
        "delivered",
        "payment_failed",
        "cancelled",
    ]
    if req.status not in valid_statuses:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid status '{req.status}'. Must be one of: {valid_statuses}",
        )

    order = db.query(Order).filter(Order.id == id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")

    order.status = req.status
    db.commit()
    db.refresh(order)
    return success_response(serialize_order(order))


@router.get("/customers")
def get_all_customers(db: Session = Depends(get_db)):
    """Admin list of registered customer accounts."""
    customers = db.query(User).filter(User.role == "customer").all()
    return success_response([
        {
            "id": c.id,
            "name": c.name,
            "email": c.email,
            "created_at": c.created_at.isoformat() if c.created_at else None,
        }
        for c in customers
    ])


_ROOT_DIR = Path(__file__).resolve().parent.parent.parent
_UPLOADS_DIR = _ROOT_DIR / "frontend" / "public" / "images" / "products" / "uploads"
_ALLOWED_MIME = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
_MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB


class AIImageSuggestionsRequest(BaseModel):
    original_url: str
    product_name: Optional[str] = ""
    description: Optional[str] = ""


class AIAutofillRequest(BaseModel):
    product_name: str
    age_group: Optional[str] = "0-3m"
    price: float = 799.0


@router.post("/products")
def admin_create_product(req: ProductCreate, db: Session = Depends(get_db)):
    """Admin-only: Create a new product with optional image_url fallback."""
    return create_catalog_product(req, db)


@router.post("/products/upload-image")
async def upload_product_image(request: Request):
    """
    Admin-only: Validate jpeg/png/webp upload (JSON base64 or multipart/form-data),
    save to frontend/public/images/products/uploads/<uuid>.jpg, and return original_url.
    """
    raw_bytes: bytes = b""
    content_type = ""
    req_ct = (request.headers.get("content-type") or "").lower()

    if "application/json" in req_ct:
        data = await request.json()
        content_type = str(data.get("content_type") or "").lower()
        b64 = str(data.get("image_base64") or "")
        if b64.startswith("data:"):
            header, b64 = b64.split(",", 1)
            if not content_type and ";" in header:
                content_type = header[5:].split(";", 1)[0].lower()
        try:
            raw_bytes = base64.b64decode(b64)
        except Exception:
            raw_bytes = b""
    else:
        body = await request.body()
        # Extract binary part from multipart/form-data without requiring python-multipart
        m_ct = re.search(rb"Content-Type:\s*([^\r\n]+)", body, re.IGNORECASE)
        if m_ct:
            content_type = m_ct.group(1).decode("utf-8", errors="ignore").strip().lower()
        sep_idx = body.find(b"\r\n\r\n")
        if sep_idx != -1:
            part = body[sep_idx + 4 :]
            end_idx = part.rfind(b"\r\n--")
            raw_bytes = part[:end_idx] if end_idx != -1 else part

    if content_type and content_type not in _ALLOWED_MIME:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image type. Allowed: image/jpeg, image/png, image/webp.",
        )
    if not raw_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Empty image payload.",
        )
    if len(raw_bytes) > _MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image file exceeds the 5 MB maximum upload limit.",
        )

    try:
        from PIL import Image
        img = Image.open(BytesIO(raw_bytes))
        if (img.format or "").upper() not in ("JPEG", "PNG", "WEBP"):
            raise ValueError("Unsupported format")
        img = img.convert("RGB")
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid image file. Please upload a valid JPEG, PNG, or WEBP image.",
        )

    _UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    uid = uuid.uuid4().hex[:12]
    dest = _UPLOADS_DIR / f"{uid}.jpg"
    img.save(dest, format="JPEG", quality=90)
    return success_response({"original_url": f"/images/products/uploads/{uid}.jpg"})


def _generate_studio_variations(source_path: Path, uid: str) -> list[str]:
    from PIL import Image, ImageDraw, ImageEnhance, ImageOps

    src = Image.open(source_path).convert("RGB")
    configs = [
        ("ai_1", "#ffffff", "#e2e8f0", 1.12, 1.04, 1.18),
        ("ai_2", "#eaf6fd", "#c4e7ff", 1.06, 1.08, 1.12),
        ("ai_3", "#fff8e6", "#ffdea0", 1.08, 1.06, 1.15),
    ]
    out_urls: list[str] = []
    for suffix, bg_hex, border_hex, contrast, brightness, sharpness in configs:
        canvas = Image.new("RGB", (600, 600), bg_hex)
        draw = ImageDraw.Draw(canvas)
        draw.rounded_rectangle([16, 16, 584, 584], radius=32, fill=bg_hex, outline=border_hex, width=6)

        framed = ImageOps.contain(src, (460, 460))
        framed = ImageEnhance.Contrast(framed).enhance(contrast)
        framed = ImageEnhance.Brightness(framed).enhance(brightness)
        framed = ImageEnhance.Sharpness(framed).enhance(sharpness)

        x = (600 - framed.width) // 2
        y = (600 - framed.height) // 2
        canvas.paste(framed, (x, y))

        out_file = _UPLOADS_DIR / f"{uid}_{suffix}.jpg"
        canvas.save(out_file, format="JPEG", quality=90)
        out_urls.append(f"/images/products/uploads/{uid}_{suffix}.jpg")
    return out_urls


@router.post("/products/ai-image-suggestions")
def ai_image_suggestions(req: AIImageSuggestionsRequest):
    """
    Admin-only: Generate 3 studio-composited .jpg variations from an uploaded photo
    with Groq-generated (or fallback) presentation style names and captions.
    """
    clean_rel = req.original_url.lstrip("/")
    source_path = _ROOT_DIR / "frontend" / "public" / clean_rel
    if not source_path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Uploaded source image not found.")

    uid = source_path.stem
    urls = _generate_studio_variations(source_path, uid)

    default_styles = [
        {
            "style_name": "Pure White Catalog Studio",
            "caption": "Crisp white catalog framing with balanced contrast for clean storefront cards.",
        },
        {
            "style_name": "Sky-Blue Pastel Card Backdrop",
            "caption": "Signature skyB pastel sky frame (#eaf6fd) tuned for high parent click-through.",
        },
        {
            "style_name": "Warm Nursery Spotlight",
            "caption": "Soft honey-cream studio glow highlighting texture, stitching, and safety details.",
        },
    ]

    prompt = (
        f"Suggest 3 short e-commerce product photography presentation styles for a kids' item: "
        f"Name='{req.product_name or 'Kids Product'}', Description='{req.description or ''}'. "
        "Reply ONLY with a JSON array of 3 objects with keys 'style_name' (3-5 words) and 'caption' (8-14 words)."
    )
    ai_raw = groq_chat(
        [
            {"role": "system", "content": "You are an e-commerce product photography director for skyB."},
            {"role": "user", "content": prompt},
        ],
        temperature=0.5,
        max_tokens=400,
    )
    styles = default_styles
    if ai_raw:
        try:
            m = re.search(r"\[.*\]", ai_raw, re.DOTALL)
            if m:
                parsed = json.loads(m.group(0))
                if isinstance(parsed, list) and len(parsed) >= 3:
                    styles = [
                        {
                            "style_name": str(parsed[i].get("style_name") or default_styles[i]["style_name"])[:60],
                            "caption": str(parsed[i].get("caption") or default_styles[i]["caption"])[:140],
                        }
                        for i in range(3)
                    ]
        except Exception:
            pass

    suggestions = [
        {
            "id": i + 1,
            "style_name": styles[i]["style_name"],
            "caption": styles[i]["caption"],
            "image_url": urls[i],
        }
        for i in range(3)
    ]
    return success_response({"suggestions": suggestions})


@router.post("/products/ai-autofill")
def ai_autofill_product(req: AIAutofillRequest):
    """
    Admin-only: One-click AI listing copy, safety metadata, and rule-based Bargain Floor recommendation.
    """
    safe_price = max(1.0, float(req.price or 799.0))
    recommended_min_floor = round(max(1.0, safe_price * 0.76), 2)
    floor_rationale = (
        f"Recommended 76% floor (₹{int(round(recommended_min_floor))}) leaves healthy "
        "negotiation room for SkyBot while protecting margin."
    )

    fallback = {
        "description": (
            f"Thoughtfully crafted {req.product_name} designed for {req.age_group or 'growing kids'}. "
            "Soft, durable, and parent-approved for everyday comfort and safe play."
        ),
        "safety_score": "Good",
        "safety_tags": ["Child Safe", "Non-Toxic", "BPA-Free"],
        "safety_summary": "Crafted with child-safe, non-toxic materials suitable for the labeled age group.",
    }

    prompt = (
        f"Create a kids' e-commerce listing for '{req.product_name}' (Age: {req.age_group}, Price: ₹{safe_price:.0f}). "
        "Reply ONLY with valid JSON containing: "
        "'description' (2 warm sentences for parents), "
        "'safety_score' ('Good', 'Medium', or 'Low'), "
        "'safety_tags' (array of 3 short tags), and "
        "'safety_summary' (1 concise sentence)."
    )
    ai_raw = groq_chat(
        [
            {"role": "system", "content": "You write accurate, parent-friendly kids product listings for skyB."},
            {"role": "user", "content": prompt},
        ],
        temperature=0.5,
        max_tokens=450,
    )
    if ai_raw:
        try:
            m = re.search(r"\{.*\}", ai_raw, re.DOTALL)
            if m:
                parsed = json.loads(m.group(0))
                if parsed.get("description"):
                    fallback["description"] = str(parsed["description"]).strip()[:500]
                if parsed.get("safety_score") in ("Good", "Medium", "Low"):
                    fallback["safety_score"] = parsed["safety_score"]
                if isinstance(parsed.get("safety_tags"), list) and parsed["safety_tags"]:
                    fallback["safety_tags"] = [str(t).strip() for t in parsed["safety_tags"][:4] if str(t).strip()]
                if parsed.get("safety_summary"):
                    fallback["safety_summary"] = str(parsed["safety_summary"]).strip()[:240]
        except Exception:
            pass

    return success_response({
        **fallback,
        "recommended_min_floor": recommended_min_floor,
        "floor_rationale": floor_rationale,
    })


@router.get("/products/ai-growth-insights")
def ai_growth_insights(db: Session = Depends(get_db)):
    """
    Admin-only: Inspect inventory stock & bargain/order metrics and return 3 actionable seller growth cards.
    """
    zero_stock = db.query(Product).filter(Product.stock_qty == 0).order_by(Product.id.asc()).limit(3).all()
    low_stock = db.query(Product).filter(Product.stock_qty > 0, Product.stock_qty <= 5).order_by(Product.stock_qty.asc()).limit(3).all()
    overstock = db.query(Product).filter(Product.stock_qty >= 80).order_by(Product.stock_qty.desc()).limit(3).all()
    total_orders = db.query(Order).count()
    bargain_count = db.query(BargainSession).count()

    restock_names = [p.name for p in (zero_stock + low_stock)[:2]]
    restock_label = ", ".join(restock_names) if restock_names else "low-stock essentials"
    over_item = overstock[0] if overstock else None
    over_text = (
        f"{over_item.name} ({over_item.stock_qty} units)"
        if over_item
        else "high-stock catalog items"
    )

    fallback_insights = [
        {
            "id": "restock",
            "title": "Restock Priority",
            "metric": f"{len(zero_stock)} out-of-stock · {len(low_stock)} low-stock",
            "action": f"Restock {restock_label} immediately to recover missed parent checkouts.",
            "cta_label": "Review Low Stock",
            "cta_href": "#inventory-table",
        },
        {
            "id": "margin",
            "title": "Bargain Floor & Margin Optimization",
            "metric": f"{bargain_count} SkyBot sessions · {total_orders} orders",
            "action": f"For overstocked {over_text}, lower the SkyBot floor by 5–8% to accelerate sell-through.",
            "cta_label": "Tune Floors Below",
            "cta_href": "#inventory-table",
        },
        {
            "id": "campaign",
            "title": "Milestone Campaign Idea",
            "metric": "0-12m & 1-2y Milestones",
            "action": "Launch a targeted 15% milestone coupon for parents upgrading from infant to toddler sizes.",
            "cta_label": "Create Promo Coupon",
            "cta_href": "/admin/coupons",
        },
    ]

    prompt = (
        f"Given skyB inventory stats: zero_stock={[p.name for p in zero_stock]}, "
        f"low_stock={[f'{p.name}({p.stock_qty})' for p in low_stock]}, "
        f"overstock={[f'{p.name}({p.stock_qty})' for p in overstock]}, "
        f"orders={total_orders}, bargain_sessions={bargain_count}. "
        "Write 3 concise 1-sentence actionable recommendations in JSON array with keys 'title' and 'action' for: "
        "1) Restock Priority, 2) Bargain Floor & Margin Optimization, 3) Milestone Campaign Idea."
    )
    ai_raw = groq_chat(
        [
            {"role": "system", "content": "You are a concise retail growth advisor for skyB sellers."},
            {"role": "user", "content": prompt},
        ],
        temperature=0.4,
        max_tokens=450,
    )
    if ai_raw:
        try:
            m = re.search(r"\[.*\]", ai_raw, re.DOTALL)
            if m:
                parsed = json.loads(m.group(0))
                if isinstance(parsed, list) and len(parsed) >= 3:
                    for i in range(3):
                        if parsed[i].get("action"):
                            fallback_insights[i]["action"] = str(parsed[i]["action"]).strip()[:200]
        except Exception:
            pass

    return success_response({"insights": fallback_insights})
