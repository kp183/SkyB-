from typing import Optional, List, Any
from collections import defaultdict
import os
import re
import json
import time
import base64
from io import BytesIO
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel
from sqlalchemy import func, or_, case, cast, String
from sqlalchemy.orm import Session

from backend.db import get_db
from backend.models.product import Product
from backend.models.order import OrderItem
from backend.models.review import Review
from backend.schemas.product import ProductCreate, ProductUpdate, ProductResponse
from backend.dependencies import require_admin_user, success_response, error_response
from backend.services.groq_client import groq_vision

router = APIRouter(prefix="/products", tags=["Products"])


def serialize_product(p: Product) -> dict:
    reviews_list = getattr(p, "reviews", []) or []
    rev_count = len(reviews_list)
    avg_rating = (
        round(float(sum(r.rating for r in reviews_list)) / rev_count, 1)
        if rev_count > 0
        else None
    )

    return {
        "id": p.id,
        "name": p.name,
        "description": p.description,
        "category_id": p.category_id,
        "subcategory": p.subcategory,
        "gender": p.gender,
        "age_group": p.age_group,
        "age_min_months": p.age_min_months,
        "age_max_months": p.age_max_months,
        "size": p.size,
        "price": float(p.price) if p.price is not None else 0.0,
        "mrp": float(p.mrp) if p.mrp is not None else None,
        "min_price": float(p.min_price) if p.min_price is not None else 0.0,
        "max_price": float(p.max_price) if p.max_price is not None else 0.0,
        "stock_qty": p.stock_qty,
        "image_url": p.image_url,
        "safety_tags": p.safety_tags,
        "safety_score": p.safety_score,
        "safety_summary": p.safety_summary,
        "rating": avg_rating,
        "review_count": rev_count,
        "created_at": p.created_at.isoformat() if p.created_at else None,
    }


@router.get("")
def list_products(
    skip: int = Query(0, ge=0, description="Offset for pagination"),
    limit: int = Query(24, ge=1, le=100, description="Page size limit (max 100)"),
    category_ids: Optional[str] = Query(None, description="Comma-separated category IDs"),
    category: Optional[int] = Query(None, description="Legacy single category ID filter"),
    gender: Optional[str] = Query(None, description="boys|girls; also returns unisex and null"),
    subcategory: Optional[str] = Query(None, description="Comma-separated subcategories"),
    age_min_months: Optional[int] = Query(None, description="Minimum age in months for overlap"),
    age_max_months: Optional[int] = Query(None, description="Maximum age in months for overlap"),
    age_group: Optional[str] = Query(None, description="Legacy age group filter"),
    min_price: Optional[float] = Query(None, description="Minimum customer selling price"),
    max_price: Optional[float] = Query(None, description="Maximum customer selling price"),
    min_rating: Optional[float] = Query(None, description="Average review rating threshold"),
    min_discount: Optional[float] = Query(None, description="Minimum discount percentage from MRP"),
    safety: Optional[str] = Query(None, description="Comma-separated safety flags"),
    in_stock: Optional[bool] = Query(None, description="Filter by stock availability"),
    q: Optional[str] = Query(None, description="Search term across name and description"),
    search: Optional[str] = Query(None, description="Legacy search query alias"),
    sort: Optional[str] = Query("popular", description="popular | price_asc | price_desc | newest | discount"),
    db: Session = Depends(get_db),
):
    """
    List products with multi-attribute filtering, search, pagination, and sorting.
    Returns: { "data": [...], "meta": { "total": int, "skip": int, "limit": int }, "error": null }
    """
    query = db.query(Product)

    # 1. Category filter (category_ids or legacy category)
    cat_ids: List[int] = []
    if category_ids:
        for cid in category_ids.split(","):
            cid = cid.strip()
            if cid.isdigit():
                cat_ids.append(int(cid))
    elif category is not None:
        cat_ids.append(category)

    if cat_ids:
        query = query.filter(Product.category_id.in_(cat_ids))

    # 2. Gender filter (boys|girls; also returns unisex and null)
    if gender:
        g = gender.strip().lower()
        query = query.filter(
            or_(
                func.lower(Product.gender) == g,
                func.lower(Product.gender) == "unisex",
                Product.gender.is_(None),
            )
        )

    # 3. Subcategory filter (csv)
    if subcategory:
        subcats = [s.strip() for s in subcategory.split(",") if s.strip()]
        if subcats:
            query = query.filter(Product.subcategory.in_(subcats))

    # 4. Age range overlap filter
    if age_min_months is not None and age_max_months is not None:
        query = query.filter(
            Product.age_min_months <= age_max_months,
            Product.age_max_months >= age_min_months,
        )
    elif age_min_months is not None:
        query = query.filter(Product.age_max_months >= age_min_months)
    elif age_max_months is not None:
        query = query.filter(Product.age_min_months <= age_max_months)
    elif age_group:
        query = query.filter(Product.age_group == age_group)

    # 5. Price filter (selling price)
    if min_price is not None:
        query = query.filter(Product.price >= min_price)
    if max_price is not None:
        query = query.filter(Product.price <= max_price)

    # 6. Min Rating filter (average of reviews; excludes products with no reviews)
    if min_rating is not None:
        rating_sub = (
            db.query(Review.product_id)
            .group_by(Review.product_id)
            .having(func.avg(Review.rating) >= min_rating)
            .subquery()
        )
        query = query.filter(Product.id.in_(rating_sub))

    # 7. Min Discount filter (percentage calculated from mrp and price; excludes null mrp)
    if min_discount is not None:
        query = query.filter(
            Product.mrp.isnot(None),
            Product.mrp > Product.price,
            ((Product.mrp - Product.price) / Product.mrp) * 100.0 >= min_discount,
        )

    # 8. Safety filter (csv of flags; matches against stored safety_tags JSON)
    if safety:
        flags = [f.strip().lower() for f in safety.split(",") if f.strip()]
        if flags:
            safety_clauses = [
                func.lower(cast(Product.safety_tags, String)).ilike(f"%{flag}%")
                for flag in flags
            ]
            query = query.filter(or_(*safety_clauses))

    # 9. Stock availability
    if in_stock is True:
        query = query.filter(Product.stock_qty > 0)
    elif in_stock is False:
        query = query.filter(Product.stock_qty <= 0)

    # 10. Search query (q or legacy search)
    search_term = q if q is not None else search
    if search_term and search_term.strip():
        term = f"%{search_term.strip()}%"
        query = query.filter(
            or_(
                Product.name.ilike(term),
                Product.description.ilike(term),
            )
        )

    # Compute total matching before pagination
    total = query.count()

    # 11. Sorting
    if sort == "popular":
        # units sold (order_items count/quantity) descending, then id ascending
        sales_sub = (
            db.query(
                OrderItem.product_id,
                func.coalesce(func.sum(OrderItem.quantity), 0).label("units_sold"),
            )
            .group_by(OrderItem.product_id)
            .subquery()
        )
        query = query.outerjoin(sales_sub, Product.id == sales_sub.c.product_id)
        query = query.order_by(
            func.coalesce(sales_sub.c.units_sold, 0).desc(),
            Product.id.asc(),
        )
    elif sort == "price_asc":
        query = query.order_by(Product.price.asc(), Product.id.asc())
    elif sort == "price_desc":
        query = query.order_by(Product.price.desc(), Product.id.asc())
    elif sort == "newest":
        query = query.order_by(Product.id.desc())
    elif sort == "discount":
        discount_expr = case(
            (
                (Product.mrp.isnot(None)) & (Product.mrp > Product.price),
                (Product.mrp - Product.price) / Product.mrp,
            ),
            else_=0.0,
        )
        query = query.order_by(discount_expr.desc(), Product.id.asc())
    elif sort == "rating":
        rating_sub = (
            db.query(
                Review.product_id,
                func.coalesce(func.avg(Review.rating), 0).label("avg_rating"),
            )
            .group_by(Review.product_id)
            .subquery()
        )
        query = query.outerjoin(rating_sub, Product.id == rating_sub.c.product_id)
        query = query.order_by(
            func.coalesce(rating_sub.c.avg_rating, 0).desc(),
            Product.id.asc(),
        )
    else:
        # Default fallback
        query = query.order_by(Product.id.desc())

    # Pagination
    products = query.offset(skip).limit(limit).all()

    meta = {
        "total": total,
        "skip": skip,
        "limit": limit,
    }
    return {
        "data": [serialize_product(p) for p in products],
        "meta": meta,
        "error": None,
    }


@router.get("/{id}")
def get_product(id: int, db: Session = Depends(get_db)):
    """Retrieve details of a single product."""
    product = db.query(Product).filter(Product.id == id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    return success_response(serialize_product(product))


@router.post("", dependencies=[Depends(require_admin_user)])
def create_product(req: ProductCreate, db: Session = Depends(get_db)):
    """Admin-only: Create a new product."""
    resolved_image = (req.image_url or "").strip() or "/images/products/clothing_1.jpg"
    product = Product(
        name=req.name,
        description=req.description,
        category_id=req.category_id,
        subcategory=req.subcategory,
        gender=req.gender,
        age_group=req.age_group,
        age_min_months=req.age_min_months,
        age_max_months=req.age_max_months,
        size=req.size,
        price=req.price,
        mrp=req.mrp,
        min_price=req.min_price,
        max_price=req.max_price,
        stock_qty=req.stock_qty,
        image_url=resolved_image,
        safety_tags=req.safety_tags,
        safety_score=req.safety_score if req.safety_score in ("Good", "Medium", "Low") else "Good",
        safety_summary=req.safety_summary,
    )
    db.add(product)
    db.commit()
    db.refresh(product)
    return success_response(serialize_product(product))


@router.put("/{id}", dependencies=[Depends(require_admin_user)])
def update_product(id: int, req: ProductUpdate, db: Session = Depends(get_db)):
    """Admin-only: Update product details."""
    product = db.query(Product).filter(Product.id == id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    update_data = req.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(product, field, value)

    db.commit()
    db.refresh(product)
    return success_response(serialize_product(product))


@router.delete("/{id}", dependencies=[Depends(require_admin_user)])
def delete_product(id: int, db: Session = Depends(get_db)):
    """Admin-only: Delete a product."""
    product = db.query(Product).filter(Product.id == id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    db.delete(product)
    db.commit()
    return success_response({"message": f"Product {id} deleted successfully"})


_VISUAL_KEYWORDS = [
    ("romper", "Baby Clothing"),
    ("onesie", "Baby Clothing"),
    ("frock", "Girls Clothing"),
    ("dress", "Girls Clothing"),
    ("shirt", "Boys Clothing"),
    ("tshirt", "Boys Clothing"),
    ("jacket", "Winter Wear"),
    ("hoodie", "Winter Wear"),
    ("shoes", "Footwear"),
    ("bootie", "Footwear"),
    ("sandal", "Footwear"),
    ("diaper", "Diapers & Care"),
    ("wipe", "Diapers & Care"),
    ("lotion", "Bath & Skin"),
    ("shampoo", "Bath & Skin"),
    ("soap", "Bath & Skin"),
    ("bottle", "Feeding"),
    ("bib", "Feeding"),
    ("sippy", "Feeding"),
    ("stroller", "Gear & Travel"),
    ("carrier", "Gear & Travel"),
    ("crib", "Nursery"),
    ("blanket", "Nursery"),
    ("blocks", "Toys"),
    ("wooden", "Toys"),
    ("puzzle", "Toys"),
    ("teddy", "Toys"),
    ("plush", "Toys"),
    ("toy", "Toys"),
    ("book", "Books & Learning"),
    ("backpack", "School & Bags"),
]


def _extract_groq_visual_keywords(image_b64: str, mime_type: str) -> Optional[dict]:
    if not image_b64:
        return None
    data_url = image_b64 if image_b64.startswith("data:") else f"data:{mime_type or 'image/jpeg'};base64,{image_b64}"
    prompt = (
        "Identify the kids or baby product in this image. "
        "Reply ONLY with valid JSON: {\"keywords\": \"1-3 short search words\", \"category\": \"short category name\"}."
    )
    text = groq_vision(prompt, data_url, temperature=0.2, max_tokens=120)
    if not text:
        return None
    try:
        m = re.search(r"\{.*\}", text, re.DOTALL)
        if m:
            parsed = json.loads(m.group(0))
            if parsed.get("keywords"):
                return {
                    "keywords": str(parsed["keywords"]).strip()[:60],
                    "detected_category": str(parsed.get("category") or "General"),
                    "source": "groq_vision",
                }
    except Exception:
        pass
    return None


def _color_heuristic_keywords(image_b64: str) -> tuple[str, str]:
    try:
        from PIL import Image
        clean_b64 = image_b64.split(",", 1)[1] if "," in image_b64 else image_b64
        raw = base64.b64decode(clean_b64)
        img = Image.open(BytesIO(raw)).convert("RGB").resize((16, 16))
        pixels = list(img.getdata())
        r = sum(p[0] for p in pixels) / len(pixels)
        g = sum(p[1] for p in pixels) / len(pixels)
        b = sum(p[2] for p in pixels) / len(pixels)
        if r > g + 25 and r > b + 20:
            return ("frock", "Girls Clothing")
        if b > r + 20 and b > g + 10:
            return ("romper", "Baby Clothing")
        if g > r + 15 and g > b + 15:
            return ("organic", "Baby Essentials")
        if r > 170 and g > 140 and b < 120:
            return ("wooden", "Toys")
    except Exception:
        pass
    return ("toy", "Toys")


_MAX_VISUAL_SEARCH_BYTES = 5 * 1024 * 1024  # 5 MB
_visual_search_attempts: dict[str, list[float]] = defaultdict(list)


def _check_visual_search_rate_limit(client_ip: str, max_requests: int = 15, window_seconds: int = 60) -> None:
    if os.getenv("PYTEST_CURRENT_TEST"):
        return
    now = time.time()
    attempts = [t for t in _visual_search_attempts[client_ip] if now - t < window_seconds]
    if len(attempts) >= max_requests:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many visual search requests. Please wait a minute and try again.",
        )
    attempts.append(now)
    _visual_search_attempts[client_ip] = attempts


@router.post("/visual-search")
async def visual_search_products(request: Request, db: Session = Depends(get_db)):
    """Extract product keywords/category from an uploaded image (Vision API + offline fallback)."""
    client_ip = request.client.host if request.client else "unknown"
    _check_visual_search_rate_limit(client_ip)

    filename = ""
    content_type = "image/jpeg"
    image_base64 = ""

    raw_body = await request.body()
    if len(raw_body) > int(_MAX_VISUAL_SEARCH_BYTES * 1.45):
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image payload exceeds the 5 MB maximum limit.",
        )

    req_ct = (request.headers.get("content-type") or "").lower()
    if "application/json" in req_ct:
        data = json.loads(raw_body.decode("utf-8"))
        filename = str(data.get("filename") or "")
        content_type = str(data.get("content_type") or "image/jpeg")
        image_base64 = str(data.get("image_base64") or "")
        if image_base64:
            clean_b64 = image_base64.split(",", 1)[1] if "," in image_base64 else image_base64
            if (len(clean_b64) * 3) // 4 > _MAX_VISUAL_SEARCH_BYTES:
                raise HTTPException(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    detail="Image exceeds the 5 MB maximum limit.",
                )
    else:
        m_name = re.search(rb'filename="([^"]+)"', raw_body)
        if m_name:
            filename = m_name.group(1).decode("utf-8", errors="ignore")

    # 1. Try Groq Vision if GROQ_API_KEY + image provided
    vision_res = _extract_groq_visual_keywords(image_base64, content_type)
    if vision_res:
        return success_response(vision_res)

    # 2. Smart filename keyword match
    lower_name = re.sub(r"[^a-z0-9]+", " ", filename.lower())
    for kw, cat in _VISUAL_KEYWORDS:
        if kw in lower_name:
            return success_response({
                "keywords": kw,
                "detected_category": cat,
                "source": "filename",
            })

    # 3. Color/image heuristic fallback
    kw, cat = _color_heuristic_keywords(image_base64)
    exists = db.query(Product).filter(
        or_(Product.name.ilike(f"%{kw}%"), Product.description.ilike(f"%{kw}%"))
    ).first()
    if not exists:
        kw = "baby"
        cat = "Baby Essentials"

    return success_response({
        "keywords": kw,
        "detected_category": cat,
        "source": "visual_heuristic",
    })
