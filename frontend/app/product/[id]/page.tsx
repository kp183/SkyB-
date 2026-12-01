"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import SafetyBadge from "@/components/SafetyBadge";
import BargainChatModal from "@/components/BargainChatModal";
import { getProductFallbackImage } from "@/components/ProductCard";
import Icon from "@/components/Icon";
import { useSkyBot } from "@/context/SkyBotContext";
import { api, getToken } from "@/lib/api";
import { trackRecentlyViewed } from "@/lib/recentlyViewed";

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const id = Number(params.id);
  const { openSkyBot } = useSkyBot();

  const [product, setProduct] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [bundles, setBundles] = useState<any[]>([]);
  const [substitutes, setSubstitutes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isBargainOpen, setIsBargainOpen] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [addMessage, setAddMessage] = useState<string | null>(null);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [wishlistMsg, setWishlistMsg] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const isLoggedIn = typeof window !== "undefined" && Boolean(getToken());

  useEffect(() => {
    if (!id) return;

    async function loadProduct() {
      setLoading(true);
      try {
        const [prod, revs, bnds, subs] = await Promise.all([
          api.getProduct(id),
          api.getReviews(id).catch(() => []),
          api.getBundleSuggestions(id).catch(() => []),
          api.getSubstitutes(id).catch(() => []),
        ]);
        setProduct(prod);
        const prodImg =
          prod?.image_url && prod.image_url.trim().length > 0
            ? prod.image_url
            : getProductFallbackImage(prod?.category_id, 0);
        setImageSrc(prodImg);
        setReviews(revs || []);
        setBundles(bnds || []);
        setSubstitutes(subs || []);
        trackRecentlyViewed(id);
      } catch (err) {
        console.error("Failed to load product details", err);
      } finally {
        setLoading(false);
      }
    }

    loadProduct();
  }, [id]);

  const handleAddToCart = async () => {
    setIsAdding(true);
    setAddMessage(null);
    try {
      await api.addToCart(product.id, 1);
      setAddMessage("Added to your Cart!");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("cart-updated"));
      }
      setTimeout(() => setAddMessage(null), 2500);
    } catch (err: any) {
      if (err.status === 401) {
        window.location.href = "/login?next=" + encodeURIComponent(`/product/${product.id}`);
      } else {
        setAddMessage(err.message || "Failed to add to cart");
      }
    } finally {
      setIsAdding(false);
    }
  };

  const handleBargainClick = () => {
    const token = getToken();
    if (!token) {
      router.push(`/login?next=${encodeURIComponent(pathname || `/product/${id}`)}`);
      return;
    }
    openSkyBot(product);
  };

  const handleToggleWishlist = async () => {
    try {
      if (isWishlisted) {
        setIsWishlisted(false);
        setWishlistMsg("Removed from wishlist");
      } else {
        await api.addToWishlist(product.id);
        setIsWishlisted(true);
        setWishlistMsg("Saved to Wishlist!");
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("wishlist-updated"));
      }
      setTimeout(() => setWishlistMsg(null), 2000);
    } catch (err: any) {
      if (err.status === 401) {
        window.location.href = "/login?next=" + encodeURIComponent(`/product/${product.id}`);
      } else {
        setWishlistMsg(err.message || "Could not save to wishlist");
        setTimeout(() => setWishlistMsg(null), 2500);
      }
    }
  };

  // Resolve product image with category fallback
  const fallbackImg = getProductFallbackImage(product?.category_id, 0);
  const initialImg =
    product?.image_url && product.image_url.trim().length > 0
      ? product.image_url
      : fallbackImg;
  const [imageSrc, setImageSrc] = useState(initialImg);

  useEffect(() => {
    if (product) {
      const fb = getProductFallbackImage(product.category_id, 0);
      setImageSrc(
        product.image_url && product.image_url.trim().length > 0
          ? product.image_url
          : fb
      );
    }
  }, [product]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8 animate-pulse min-h-[750px]">
        <div className="h-6 w-32 bg-surface-container-high rounded-full" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          <div className="aspect-square w-full rounded-2xl bg-surface-container-low" />
          <div className="space-y-4">
            <div className="h-10 w-3/4 bg-surface-container-low rounded-full" />
            <div className="h-8 w-1/3 bg-surface-container-low rounded-full" />
            <div className="h-28 w-full bg-surface-container-low rounded-xl" />
            <div className="h-12 w-full bg-surface-container-low rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center bg-surface-container-lowest rounded-2xl shadow-[0_8px_0_#bdc8d1]">
        <p className="text-xl sm:text-2xl font-bold text-on-surface">Product not found.</p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-primary text-on-primary text-sm sm:text-base font-bold shadow-[0_3px_0_#004965]"
        >
          <Icon name="arrow_back" size={18} />
          <span>Back to Catalog</span>
        </Link>
      </div>
    );
  }

  const averageRating =
    reviews.length > 0
      ? (
        reviews.reduce((acc, r) => acc + (r.rating || 5), 0) / reviews.length
      ).toFixed(1)
      : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 space-y-8 pb-28 sm:pb-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-low text-on-surface hover:bg-surface-container font-label-md text-label-md shadow-[0_2px_0_#bdc8d1] transition-all"
      >
        <Icon name="arrow_back" size={18} />
        <span>Back to Play Catalog</span>
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        {/* Product Image */}
        <div className="relative overflow-hidden rounded-2xl bg-surface-container-low p-6 shadow-[0_8px_0_#c4e7ff] flex items-center justify-center aspect-square">
          <Image
            src={imageSrc}
            alt={product.name || "Product image"}
            width={400}
            height={400}
            unoptimized
            className="w-full h-full object-contain hover:scale-105 transition-transform duration-300"
            onError={() => setImageSrc(fallbackImg)}
            priority
          />
          <button
            onClick={handleToggleWishlist}
            className={`absolute top-4 right-4 w-10 h-10 rounded-full bg-surface-container-lowest flex items-center justify-center shadow-[0_2px_0_#bdc8d1] transition-colors cursor-pointer ${isWishlisted ? "text-secondary font-bold" : "text-on-surface-variant hover:text-secondary"
              }`}
            title="Save to Wishlist"
          >
            <Icon name={isWishlisted ? "favorite" : "favorite_border"} size={20} />
          </button>
        </div>

        {/* Product Info */}
        <div className="space-y-5 bg-surface-container-lowest p-6 rounded-2xl shadow-[0_8px_0_#ffdadc]">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="rounded-full bg-primary-fixed text-on-primary-fixed px-3 py-1 font-label-sm text-label-sm font-bold shadow-[0_2px_0_#7bd0ff]">
                👶 Age: {product.age_group}
              </span>
              {product.size && (
                <span className="rounded-full bg-secondary-fixed text-on-secondary-fixed px-3 py-1 font-label-sm text-label-sm font-bold shadow-[0_2px_0_#fe7488]">
                  📏 Size: {product.size}
                </span>
              )}
              <span className="rounded-full bg-surface-container text-on-surface px-3 py-1 font-label-sm text-label-sm font-bold">
                📦 {product.stock_qty} in stock
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface leading-tight">
              {product.name}
            </h1>
            <div className="mt-3 flex items-baseline gap-3">
              <span className="text-2xl sm:text-3xl text-primary font-extrabold">
                ₹{product.price.toFixed(2)}
              </span>
              <span className="font-body-md text-body-md text-on-surface-variant line-through">
                ₹{(product.price * 1.25).toFixed(2)}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-container font-label-sm text-label-sm font-bold shadow-[0_1px_0_#fe7488]">
                Save 20%
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="border-t border-surface-container-high pt-4">
            <h3 className="font-label-sm text-label-sm font-bold uppercase tracking-wider text-on-surface-variant mb-1.5">
              Product Story &amp; Details
            </h3>
            <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Safety-First Badge */}
          <SafetyBadge
            score={product.safety_score}
            summary={product.safety_summary}
            tags={product.safety_tags}
          />

          {/* Action CTAs (Desktop / Tablet) */}
          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleBargainClick}
              className="flex-1 flex items-center justify-center gap-2 rounded-full btn-bargain-action py-3 px-4 text-sm sm:text-base font-bold whitespace-nowrap cursor-pointer transition-all"
            >
              <Icon name="smart_toy" size={20} />
              <span>Bargain with Bot</span>
            </button>

            <button
              onClick={handleAddToCart}
              disabled={isAdding}
              className="flex-1 flex items-center justify-center gap-2 rounded-full btn-add-action py-3 px-4 text-sm sm:text-base font-bold whitespace-nowrap cursor-pointer transition-all disabled:opacity-50"
            >
              <Icon name="shopping_cart" size={20} />
              <span>{isAdding ? "Adding..." : "Add to Cart"}</span>
            </button>
          </div>

          {addMessage && (
            <p className="text-center font-label-md text-label-md text-primary font-bold animate-pulse">
              {addMessage}
            </p>
          )}
          {wishlistMsg && (
            <p className="text-center font-label-sm text-label-sm text-secondary font-bold">
              {wishlistMsg}
            </p>
          )}
        </div>
      </div>

      {/* Smart Substitution Alternatives */}
      {substitutes.length > 0 && (
        <div
          id="smart-substitutes-section"
          className="border-t border-surface-container-high pt-8 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed text-primary px-3 py-0.5 font-label-sm text-xs font-bold mb-1">
                <Icon name="swap_horiz" size={14} />
                <span>Smart Substitution</span>
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-on-surface">
                {product.stock_qty === 0 ? "Out of Stock Alternatives" : "Similar In-Stock Alternatives"}
              </h2>
            </div>
            {product.stock_qty === 0 && (
              <span className="rounded-full bg-secondary-fixed text-secondary px-3 py-1 font-label-sm text-xs font-bold">
                Currently Out of Stock
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {substitutes.map((sub: any, idx: number) => {
              const rimColor = idx % 3 === 0 ? "#c4e7ff" : idx % 3 === 1 ? "#ffdadc" : "#ffdf9f";
              return (
                <div
                  key={sub.product_id}
                  style={{ boxShadow: `0 6px 0 ${rimColor}` }}
                  className="rounded-2xl bg-surface-container-lowest p-4 flex items-center gap-4 border border-surface-container hover:-translate-y-0.5 transition-transform"
                >
                  <Link
                    href={`/product/${sub.product_id}`}
                    className="w-20 h-20 rounded-xl bg-surface-container-low overflow-hidden shrink-0 flex items-center justify-center"
                  >
                    {sub.image_url ? (
                      <Image
                        src={sub.image_url}
                        alt={sub.name}
                        width={80}
                        height={80}
                        unoptimized
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Icon name="inventory_2" size={28} className="text-primary" />
                    )}
                  </Link>
                  <div className="flex-1 min-w-0">
                    <span className="font-label-sm text-[10px] uppercase tracking-wider text-primary font-bold block">
                      {sub.reason || "In-Stock Match"}
                    </span>
                    <Link href={`/product/${sub.product_id}`}>
                      <h3 className="font-label-md text-sm font-bold text-on-surface truncate hover:text-primary">
                        {sub.name}
                      </h3>
                    </Link>
                    <div className="flex items-center justify-between mt-2">
                      <span className="font-headline-sm text-base font-extrabold text-primary">
                        ₹{Number(sub.price).toLocaleString("en-IN")}
                      </span>
                      <Link
                        href={`/product/${sub.product_id}`}
                        className="px-3 py-1 rounded-full bg-[#00668a] text-white font-label-sm text-xs font-bold shadow-[0_3px_0_#004965]"
                      >
                        View
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Stitch Reviews & Ratings Section */}
      <div id="product-reviews-section" className="border-t border-surface-container-high pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-on-surface">
              Customer Reviews &amp; Ratings ({reviews.length})
            </h2>
            <p className="text-sm text-on-surface-variant">
              Verified parent feedback on quality, sizing, and child safety.
            </p>
          </div>
          {averageRating && (
            <div className="flex items-center gap-2 bg-surface-container-lowest px-4 py-2 rounded-full shadow-[0_4px_0_#ffdea0] border border-[#ffdea0]">
              <Icon name="star" size={20} className="text-[#e1a800]" />
              <span className="font-bold text-base sm:text-lg text-on-surface">
                {averageRating} / 5
              </span>
              <span className="text-xs text-on-surface-variant font-semibold">
                ({reviews.length} {reviews.length === 1 ? "review" : "reviews"})
              </span>
            </div>
          )}
        </div>

        {/* Star Distribution + Write a Review Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Star Distribution Card */}
          <div className="lg:col-span-5 rounded-2xl bg-surface-container-lowest p-5 shadow-[0_6px_0_#c4e7ff] border border-surface-container space-y-3">
            <h3 className="font-bold text-on-surface text-base">Rating Breakdown</h3>
            {[5, 4, 3, 2, 1].map((star) => {
              const count = reviews.filter((r) => Number(r.rating) === star).length;
              const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-3 text-sm">
                  <span className="w-12 font-bold text-on-surface shrink-0">{star} ★</span>
                  <div className="flex-1 h-2.5 bg-surface-container rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#e1a800] rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-10 text-right text-xs font-semibold text-on-surface-variant">
                    {pct}%
                  </span>
                </div>
              );
            })}
          </div>

          {/* Interactive Write a Review Form */}
          <div className="lg:col-span-7 rounded-2xl bg-surface-container-lowest p-5 shadow-[0_6px_0_#ffdadc] border border-surface-container">
            <h3 className="font-bold text-on-surface text-base mb-3">Write a Review</h3>
            {isLoggedIn ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setReviewError(null);
                  setReviewSuccess(null);
                  if (reviewComment.trim().length < 2) {
                    setReviewError("Please write at least 2 characters in your review.");
                    return;
                  }
                  setSubmittingReview(true);
                  try {
                    const created = await api.createReview(
                      product.id,
                      reviewRating,
                      reviewComment.trim()
                    );
                    setReviews((prev) => [created, ...prev]);
                    setProduct((prev: any) =>
                      prev
                        ? {
                            ...prev,
                            rating: created.average_rating ?? prev.rating,
                            review_count: created.review_count ?? (prev.review_count || 0) + 1,
                          }
                        : prev
                    );
                    setReviewComment("");
                    setReviewRating(5);
                    setReviewSuccess("Thank you! Your review has been published.");
                  } catch (err: any) {
                    setReviewError(err?.message || "Failed to submit review.");
                  } finally {
                    setSubmittingReview(false);
                  }
                }}
                className="space-y-3"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-on-surface-variant">Your Rating:</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        aria-label={`Rate ${star} stars`}
                        className={`text-2xl leading-none transition-transform hover:scale-110 cursor-pointer ${
                          star <= reviewRating ? "text-[#e1a800]" : "text-outline-variant"
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  rows={3}
                  placeholder="Share how this worked for your child (fit, material, play value)..."
                  className="w-full rounded-xl border border-outline-variant/60 bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-[#00668a]"
                />

                {reviewError && (
                  <p className="text-xs font-bold text-[#fe7488]">{reviewError}</p>
                )}
                {reviewSuccess && (
                  <p className="text-xs font-bold text-[#00668a]">{reviewSuccess}</p>
                )}

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-5 py-2.5 rounded-full bg-[#00668a] text-white font-bold text-sm shadow-[0_4px_0_#004965] active:translate-y-[1px] active:shadow-[0_2px_0_#004965] transition-all cursor-pointer disabled:opacity-60"
                >
                  {submittingReview ? "Submitting..." : "Submit Review"}
                </button>
              </form>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-container-low p-4 rounded-xl">
                <p className="text-sm text-on-surface-variant">
                  Sign in as a parent to share your review and rating.
                </p>
                <button
                  type="button"
                  onClick={() => router.push(`/login?next=${encodeURIComponent(pathname || "/")}`)}
                  className="px-4 py-2 rounded-full bg-[#00668a] text-white font-bold text-xs shadow-[0_3px_0_#004965] cursor-pointer shrink-0"
                >
                  Sign In to Review
                </button>
              </div>
            )}
          </div>
        </div>

        {reviews.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl bg-surface-container-lowest p-5 shadow-[0_6px_0_#c4e7ff] border border-surface-container space-y-2.5 flex flex-col justify-between"
              >
                <div>
                  <div className="text-[#e1a800] text-sm tracking-wider">
                    {"★".repeat(Math.min(rev.rating || 5, 5))}
                    <span className="text-outline-variant">
                      {"★".repeat(Math.max(0, 5 - Math.min(rev.rating || 5, 5)))}
                    </span>
                  </div>
                  <p className="mt-2 font-body-md text-body-md text-on-surface-variant italic leading-relaxed">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-surface-container-high">
                  <Icon name="check_circle" size={18} className="text-[#00668a]" />
                  <span className="font-label-sm text-label-sm text-on-surface-variant font-bold">
                    {rev.reviewer_name || "Verified Parent"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="font-body-md text-body-md text-on-surface-variant">
            No customer reviews yet for this product. Be the first to review!
          </p>
        )}
      </div>

      {/* Sticky Mobile Action Bar (Hidden on sm screens, visible on mobile 390px) */}
      <div
        id="product-sticky-action-bar"
        className="fixed bottom-0 left-0 w-full z-40 bg-surface-container-lowest/95 backdrop-blur-md p-3 pb-safe border-t border-surface-container flex items-center gap-3 sm:hidden shadow-[0_-4px_16px_rgba(0,30,44,0.08)]"
      >
        {/* Wishlist Heart Button */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label="Save to Wishlist"
          id="sticky-btn-wishlist"
          className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 border transition-all cursor-pointer ${isWishlisted
            ? "bg-secondary text-white border-secondary shadow-[0_2px_0_#730425]"
            : "bg-surface-container-low text-on-surface-variant border-surface-container-high hover:text-secondary shadow-[0_2px_0_#bdc8d1]"
            }`}
        >
          <Icon name={isWishlisted ? "favorite" : "favorite_border"} className="w-6 h-6" />
        </button>

        {/* Bargain Button */}
        <button
          type="button"
          onClick={handleBargainClick}
          id="sticky-btn-bargain"
          className="flex-1 h-12 flex items-center justify-center gap-1.5 rounded-full btn-bargain-action font-headline-sm text-headline-sm font-bold cursor-pointer"
        >
          <Icon name="smart_toy" className="w-5 h-5" />
          <span>Bargain</span>
        </button>

        {/* Add to Cart Button */}
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={isAdding}
          id="sticky-btn-add-cart"
          className="flex-1 h-12 flex items-center justify-center gap-1.5 rounded-full btn-add-action font-headline-sm text-headline-sm font-bold cursor-pointer disabled:opacity-50"
        >
          <Icon name="shopping_cart" className="w-5 h-5" />
          <span>{isAdding ? "Adding..." : "Add to Cart"}</span>
        </button>
      </div>
    </div>
  );
}
