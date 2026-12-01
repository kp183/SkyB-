"""
Shared Groq OpenAI-compatible client for all skyB AI features.
Automatically skips live network calls during Pytest (PYTEST_CURRENT_TEST)
or when GROQ_API_KEY is missing/placeholder, returning None so deterministic
fallbacks always run cleanly.
"""

import json
import os
import urllib.request
from typing import List, Dict, Any, Optional

GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions"
TEXT_MODELS = ("llama-3.1-8b-instant", "openai/gpt-oss-20b")
VISION_MODELS = (
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "llama-3.2-11b-vision-preview",
)
_PLACEHOLDERS = {"", "your_groq_api_key_placeholder", "your_groq_api_key"}


def _get_groq_key() -> Optional[str]:
    if os.getenv("PYTEST_CURRENT_TEST"):
        return None
    key = os.getenv("GROQ_API_KEY", "").strip()
    if key in _PLACEHOLDERS:
        return None
    return key


def _call_groq(
    models: tuple[str, ...],
    messages: List[Dict[str, Any]],
    *,
    temperature: float = 0.7,
    max_tokens: int = 350,
    timeout: int = 10,
) -> Optional[str]:
    api_key = _get_groq_key()
    if not api_key:
        return None

    for model_name in models:
        payload = {
            "model": model_name,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }
        try:
            req = urllib.request.Request(
                GROQ_CHAT_URL,
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                    "User-Agent": "SkyB-Kids-Store/1.0",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            content = (
                data.get("choices", [{}])[0]
                .get("message", {})
                .get("content", "")
                .strip()
            )
            if content:
                return content
        except Exception as exc:
            print(f"[GROQ-FALLBACK] Model {model_name} failed: {exc}")

    return None


def groq_chat(
    messages: List[Dict[str, Any]],
    *,
    temperature: float = 0.7,
    max_tokens: int = 350,
    timeout: int = 10,
) -> Optional[str]:
    """Run a text chat completion on Groq, returning None if unavailable."""
    return _call_groq(
        TEXT_MODELS,
        messages,
        temperature=temperature,
        max_tokens=max_tokens,
        timeout=timeout,
    )


def groq_vision(
    prompt: str,
    image_data_url: str,
    *,
    temperature: float = 0.2,
    max_tokens: int = 150,
    timeout: int = 12,
) -> Optional[str]:
    """Run a vision completion on Groq using a base64 data URL, returning None if unavailable."""
    if not image_data_url:
        return None
    if not image_data_url.startswith("data:"):
        image_data_url = f"data:image/jpeg;base64,{image_data_url}"

    messages = [
        {
            "role": "user",
            "content": [
                {"type": "text", "text": prompt},
                {"type": "image_url", "image_url": {"url": image_data_url}},
            ],
        }
    ]
    return _call_groq(
        VISION_MODELS,
        messages,
        temperature=temperature,
        max_tokens=max_tokens,
        timeout=timeout,
    )
