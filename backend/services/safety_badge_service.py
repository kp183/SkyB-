"""
Safety-First Product Badge Service (P0 Feature)
Logic: NLP keyword extraction + optional Groq LLM summary.
Caches safety_score and safety_summary on products table.
"""

from typing import Dict, Any
from sqlalchemy.orm import Session
from backend.models.product import Product
from backend.services.groq_client import groq_chat

SAFETY_KEYWORDS = {
    "choking": ("Low", "Warning: Contains small parts that may pose a choking hazard for children under 3 years."),
    "small parts": ("Low", "Contains small detachable components; keep away from toddlers."),
    "flammable": ("Low", "Keep away from open flames and high heat sources."),
    "bpa-free": ("Good", "Certified BPA-free food-grade materials, completely safe for infants."),
    "non-toxic": ("Good", "Crafted with certified 100% non-toxic, eco-friendly organic materials."),
    "hypoallergenic": ("Good", "Dermatologically tested and hypoallergenic for delicate skin."),
    "organic cotton": ("Good", "Made with 100% certified pure organic cotton."),
}


def get_or_generate_safety_badge(db: Session, product: Product) -> Dict[str, Any]:
    """
    Returns safety badge data. If not cached on product, computes and updates DB.
    """
    if product.safety_score and product.safety_summary:
        return {
            "product_id": product.id,
            "safety_score": product.safety_score,
            "safety_summary": product.safety_summary,
            "safety_tags": product.safety_tags or [],
        }

    # Keyword scan
    desc_lower = product.description.lower() if product.description else ""
    detected_tags = list(product.safety_tags) if product.safety_tags else []

    score = "Good"
    summary = "Meets standard children safety quality guidelines."

    # Analyze description and tags
    for kw, (kw_score, kw_summary) in SAFETY_KEYWORDS.items():
        if kw in desc_lower or any(kw in str(t).lower() for t in detected_tags):
            if kw_score == "Low":
                score = "Low"
                summary = kw_summary
                if kw not in detected_tags:
                    detected_tags.append(kw.title())
                break
            elif kw_score == "Good" and score != "Low":
                score = "Good"
                summary = kw_summary
                if kw not in detected_tags:
                    detected_tags.append(kw.title())

    # Optional Groq LLM enrichment
    prompt = (
        f"Analyze this kids' product for safety: Name: '{product.name}', Category: {product.category_id}, "
        f"Description: '{product.description}'. Provide a concise 1-2 line safety summary for parents."
    )
    ai_summary = groq_chat(
        [
            {"role": "system", "content": "You summarize child product safety clearly and concisely for parents."},
            {"role": "user", "content": prompt},
        ],
        temperature=0.3,
        max_tokens=400,
    )
    if ai_summary:
        summary = ai_summary

    # Cache on product record
    product.safety_score = score
    product.safety_summary = summary
    product.safety_tags = detected_tags
    db.commit()
    db.refresh(product)

    return {
        "product_id": product.id,
        "safety_score": product.safety_score,
        "safety_summary": product.safety_summary,
        "safety_tags": product.safety_tags or [],
    }
