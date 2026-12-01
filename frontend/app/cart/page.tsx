"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { api } from "@/lib/api";
import Icon from "@/components/Icon";

function CartItemRow({
  item,
  idx,
  onUpdateQuantity,
  onRemove,
}: {
  item: any;
  idx: number;
  onUpdateQuantity: (id: number, qty: number) => void;
  onRemove: (id: number) => void;
}) {
  const shadowColor = idx % 2 === 0 ? "#c4e7ff" : "#ffdadc";
  const [imgSrc, setImgSrc] = useState<string>(
    item.product_image && item.product_image.trim().length > 0
      ? item.product_image
      : "/catalog/general.svg"
  );

  return (
    <div
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 rounded-2xl bg-surface-container-lowest p-4 transition-all"
      style={{ boxShadow: `0 6px 0 ${shadowColor}` }}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl bg-surface-container-low p-2 flex items-center justify-center shrink-0 overflow-hidden relative">
          <Image
            src={imgSrc}
            alt={item.product_name || "Cart item"}
            width={70}
            height={70}
            unoptimized
            className="h-full w-full object-contain"
            onError={() => setImgSrc("/catalog/general.svg")}
          />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-sm sm:text-base text-on-surface truncate">
            {item.product_name}
          </h3>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <span className="text-base sm:text-lg font-extrabold text-primary">
              ₹{item.agreed_price.toFixed(2)}
            </span>
            {item.is_bargained && (
              <span className="inline-flex items-center gap-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed px-2 py-0.5 text-[10px] sm:text-xs font-bold shadow-[0_1px_0_#f9bd22]">
                <Icon name="smart_toy" size={13} className="shrink-0" />
                <span>Bargained</span>
              </span>
            )}
          </div>
          {item.is_bargained && (
            <p className="text-[10px] sm:text-[11px] text-on-surface-variant mt-0.5">
              Original ₹{item.original_price.toFixed(2)} · Excluded from coupons to lock bottom floor price
            </p>
          )}
        </div>
      </div>

      {/* Quantity & Delete Controls */}
      <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-surface-container-high/60 shrink-0">
        <div className="flex items-center rounded-full bg-surface-container px-2 py-1 shadow-[0_2px_0_#bdc8d1]">
          <button
            onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
            className="w-7 h-7 rounded-full flex items-center justify-center text-on-surface font-bold hover:bg-surface-container-high transition-colors cursor-pointer text-sm"
            aria-label="Decrease quantity"
          >
            -
          </button>
          <span className="px-3 font-bold text-sm text-on-surface min-w-[28px] text-center">
            {item.quantity}
          </span>
          <button
            onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
            className="w-7 h-7 rounded-full flex items-center justify-center text-on-surface font-bold hover:bg-surface-container-high transition-colors cursor-pointer text-sm"
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm font-bold text-on-surface sm:hidden">
            ₹{(item.agreed_price * item.quantity).toFixed(2)}
          </span>
          <button
            onClick={() => onRemove(item.id)}
            className="w-8 h-8 rounded-full bg-surface-container-low text-secondary hover:bg-secondary-container hover:text-on-secondary flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Remove item"
            aria-label="Remove item"
          >
            <Icon name="delete" className="text-secondary" size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CartPage() {
  const [cart, setCart] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  async function loadCart() {
    setLoading(true);
    try {
      const data = await api.getCart();
      setCart(data);
    } catch (err: any) {
      if (err.status === 401) {
        window.location.href = "/login";
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCart();
  }, []);

  const handleUpdateQuantity = async (itemId: number, newQty: number) => {
    if (newQty < 1) return;
    try {
      await api.updateCartItem(itemId, newQty);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("cart-updated"));
      }
      loadCart();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemove = async (itemId: number) => {
    try {
      await api.deleteCartItem(itemId);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("cart-updated"));
      }
      loadCart();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-on-surface-variant animate-pulse">
        Gathering your treasure loot cart...
      </div>
    );
  }

  const items = cart?.items || [];

  return (
    <div className="mx-auto max-w-5xl px-3 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl sm:text-2xl font-bold text-on-surface flex items-center gap-2">
          <Icon name="shopping_bag" className="text-primary shrink-0" size={28} />
          <span>Shopping Cart ({items.length})</span>
        </h1>
        <Link
          href="/"
          className="text-xs sm:text-sm text-primary font-bold hover:underline flex items-center gap-1 shrink-0"
        >
          <span>Continue Shopping</span>
          <Icon name="arrow_forward" size={16} />
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl bg-surface-container-lowest p-8 sm:p-12 text-center space-y-4 shadow-[0_8px_0_#bdc8d1]">
          <div className="w-16 h-16 rounded-full bg-surface-container-low flex items-center justify-center mx-auto text-primary">
            <Icon name="production_quantity_limits" size={36} />
          </div>
          <p className="font-bold text-lg sm:text-xl text-on-surface">Your loot chest is empty!</p>
          <p className="text-sm text-on-surface-variant max-w-md mx-auto">
            Explore safe wooden toys, cozy swaddles, or haggle for secret discounts at the SkyBot Bargain Arcade.
          </p>
          <Link
            href="/"
            className="mt-2 inline-flex items-center gap-2 rounded-full bg-primary text-on-primary px-6 py-3 font-bold text-sm sm:text-base shadow-[0_4px_0_#004965] hover:bg-on-primary-container transition-all"
          >
            <span>Explore Playground Catalog</span>
            <Icon name="rocket_launch" size={18} />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-start">
          {/* Cart Item List */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item: any, idx: number) => (
              <CartItemRow
                key={item.id}
                item={item}
                idx={idx}
                onUpdateQuantity={handleUpdateQuantity}
                onRemove={handleRemove}
              />
            ))}
          </div>

          {/* Cart Summary */}
          <div className="rounded-2xl bg-surface-container-lowest p-5 sm:p-6 shadow-[0_8px_0_#c4e7ff] h-fit space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-on-surface">
              Order Summary
            </h2>

            <div className="space-y-2.5 text-xs sm:text-sm border-b border-surface-container-high pb-4">
              <div className="flex justify-between text-on-surface-variant">
                <span>Non-Bargained Subtotal:</span>
                <span className="font-bold text-on-surface">
                  ₹{cart.non_bargained_subtotal?.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-on-surface-variant">
                <span>Bargained Subtotal:</span>
                <span className="font-bold text-on-surface">
                  ₹{cart.bargained_subtotal?.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-on-surface-variant">
                <span>Express Delivery:</span>
                <span className="font-bold text-primary">FREE</span>
              </div>
            </div>

            <div className="flex items-baseline justify-between font-bold text-on-surface">
              <span className="text-base sm:text-lg">Total:</span>
              <span className="text-xl sm:text-2xl text-primary font-extrabold">₹{cart.total_amount?.toFixed(2)}</span>
            </div>

            <Link
              href="/checkout"
              className="w-full flex items-center justify-center gap-2 rounded-full bg-secondary-container text-on-secondary py-3 px-4 font-bold text-sm sm:text-base shadow-[0_4px_0_#730425] hover:brightness-105 active:translate-y-[2px] active:shadow-[0_1px_0_#730425] transition-all whitespace-nowrap"
            >
              <span>Proceed to Checkout</span>
              <Icon name="arrow_forward" size={18} className="shrink-0" />
            </Link>

            <p className="text-center text-[11px] text-on-surface-variant leading-relaxed">
              Available store coupons automatically apply at checkout to non-bargained items only.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
