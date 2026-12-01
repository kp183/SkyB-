from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from backend.db import get_db
from backend.models.review import Review
from backend.models.product import Product
from backend.models.user import User
from backend.schemas.review import ReviewCreate, ReviewResponse
from backend.dependencies import get_current_user, success_response

router = APIRouter(tags=["Reviews"])


@router.get("/products/{id}/reviews")
def get_product_reviews(id: int, db: Session = Depends(get_db)):
    """Retrieve all reviews for a product (seeded for demo)."""
    product = db.query(Product).filter(Product.id == id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    reviews = db.query(Review).filter(Review.product_id == id).order_by(Review.id.desc()).all()
    user_ids = [r.user_id for r in reviews if r.user_id is not None]
    users_map = {}
    if user_ids:
        for u in db.query(User).filter(User.id.in_(user_ids)).all():
            users_map[u.id] = u.name

    data = [
        {
            "id": r.id,
            "product_id": r.product_id,
            "user_id": r.user_id,
            "reviewer_name": users_map.get(r.user_id, "Verified Parent"),
            "rating": r.rating,
            "comment": r.comment,
        }
        for r in reviews
    ]
    return success_response(data)


@router.post("/products/{id}/reviews")
def create_product_review(
    id: int,
    req: ReviewCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Authenticated customer submits a review; returns updated average_rating and review_count."""
    product = db.query(Product).filter(Product.id == id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    review = Review(
        product_id=id,
        user_id=current_user.id,
        rating=req.rating,
        comment=req.comment.strip(),
    )
    db.add(review)
    db.commit()
    db.refresh(review)

    all_reviews = db.query(Review).filter(Review.product_id == id).all()
    review_count = len(all_reviews)
    average_rating = (
        round(float(sum(r.rating for r in all_reviews)) / review_count, 1)
        if review_count > 0
        else 0.0
    )

    return success_response({
        "id": review.id,
        "product_id": review.product_id,
        "user_id": review.user_id,
        "reviewer_name": current_user.name,
        "rating": review.rating,
        "comment": review.comment,
        "average_rating": average_rating,
        "review_count": review_count,
    })
