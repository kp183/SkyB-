"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { api, getCurrentStoredUser } from "@/lib/api";
import Icon from "@/components/Icon";

const SHADOW_RIMS = ["#c4e7ff", "#ffdadc", "#ffdf9f"];

export default function ReorderPage() {
  const [user, setUser] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [addedIds, setAddedIds] = useState<Record<number, boolean>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [reorderingAll, setReorderingAll] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  useEffect(() => {
    const u = getCurrentStoredUser();
    setUser(u);

    async function loadPredictions() {
      setLoading(true);
      try {
        let preds: any[] = [];
        if (u?.id) {
          preds = (await api.getReorderPredictions(u.id)) || [];
        }

        const catalogRes = await api.getProductsWithMeta({ limit: 100 });
        const catalogMap = new Map<number, any>();
        (catalogRes.data || []).forEach((p: any) => catalogMap.set(p.id, p));

        const enriched = preds.map((pred) => {
          const prod = catalogMap.get(pred.product_id);
          return {
            ...pred,
            price: Number(prod?.price ?? pred.price ?? 499),
            mrp: prod?.mrp ? Number(prod.mrp) : null,
            description: prod?.description || "Recurring family essential",
            safety_summary: prod?.safety_summary || "Safety info on every product",
            is_running_low: Boolean(pred.due_soon || (typeof pred.days_until_reorder === "number" && pred.days_until_reorder <= 5)),
          };
        });

        setItems(enriched);
        const initQty: Record<number, number> = {};
        enriched.forEach((it) => {
          initQty[it.product_id] = 1;
        });
        setQuantities(initQty);
      } catch (err) {
        console.error("Failed to load reorder predictions:", err);
      } finally {
        setLoading(false);
      }
    }

    loadPredictions();
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.product_name?.toLowerCase().includes(q) ||
        it.description?.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  const totalSubtotal = useMemo(() => {
    return filteredItems.reduce(
      (sum, it) => sum + Number(it.price || 0) * (quantities[it.product_id] || 1),
      0
    );
  }, [filteredItems, quantities]);

  const updateQty = (productId: number, delta: number) => {
    setQuantities((prev) => ({
      ...prev,
      [productId]: Math.max(1, (prev[productId] || 1) + delta),
    }));
  };

  const handleReorderSingle = async (item: any) => {
    if (!user) {
      window.location.href = "/login?next=/reorder";
      return;
    }
    const qty = quantities[item.product_id] || 1;
    try {
      await api.addToCart(item.product_id, qty);
      window.dispatchEvent(new Event("skyb_cart_change"));
      setAddedIds((prev) => ({ ...prev, [item.product_id]: true }));
      setBannerMsg(`Added ${item.product_name} (×${qty}) to your cart.`);
    } catch (err: any) {
      alert(err.message || "Failed to reorder item");
    }
  };

  const handleReorderAll = async () => {
    if (!user) {
      window.location.href = "/login?next=/reorder";
      return;
    }
    if (filteredItems.length === 0) return;
    setReorderingAll(true);
    setBannerMsg(null);
    try {
      for (const item of filteredItems) {
        const qty = quantities[item.product_id] || 1;
        await api.addToCart(item.product_id, qty);
        setAddedIds((prev) => ({ ...prev, [item.product_id]: true }));
      }
      window.dispatchEvent(new Event("skyb_cart_change"));
      setBannerMsg(`Reordered all ${filteredItems.length} essentials to your cart!`);
    } catch (err: any) {
      alert(err.message || "Failed to reorder all items");
    } finally {
      setReorderingAll(false);
    }
  };

  return (
    <div className="w-full bg-background min-h-[calc(100vh-280px)] pb-16">
      <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-on-surface-variant font-label-sm text-label-sm mb-4">
          <Link className="hover:text-primary transition-colors" href="/">Home</Link>
          <Icon name="chevron_right" size={14} />
          <Link className="hover:text-primary transition-colors" href="/account">My Account</Link>
          <Icon name="chevron_right" size={14} />
          <span className="text-primary font-bold">Quick Re-Order</span>
        </nav>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 bg-surface-container-low px-4 py-1 rounded-full mb-2">
              <Icon name="autorenew" size={18} className="text-primary" />
              <span className="font-label-sm text-label-sm text-primary uppercase tracking-wider font-bold">
                Smart Pantry Sync
              </span>
            </div>
            <h1 className="font-headline-xl text-3xl sm:text-[40px] leading-tight font-bold text-on-surface tracking-tight">
              Quick Re-Order Pantry
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1">
              Replenish diapering, wipes, and feeding staples based on your past order intervals.
            </p>
          </div>
          <div className="flex items-center gap-3 bg-surface-container-lowest px-4 py-2.5 rounded-2xl shadow-[0_4px_0_#d5e3fc] self-start lg:self-auto">
            <div className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-primary flex-shrink-0">
              <Icon name="calendar_clock" size={22} />
            </div>
            <div>
              <span className="font-label-sm text-xs text-on-surface-variant block">Tracked Essentials</span>
              <span className="font-label-md text-sm text-on-surface font-bold">
                {items.length} recurring items
              </span>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-surface-container-low p-5 mb-6 shadow-[0_8px_0_#d5e3fc]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start md:items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-[#fe7488] text-white flex items-center justify-center flex-shrink-0 shadow-[0_3px_0_#730425]">
                <Icon name="notifications_active" size={24} />
              </div>
              <div>
                <h2 className="font-headline-sm text-lg font-bold text-on-surface">
                  Running low on baby essentials?
                </h2>
                <p className="font-body-sm text-sm text-on-surface-variant">
                  Replenishment intervals are calculated from your past order history.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 bg-surface-container-lowest px-4 py-2 rounded-full flex-shrink-0">
              <Icon name="shield" size={18} className="text-primary" />
              <span className="font-label-sm text-xs text-primary font-bold">
                Safety info on every product
              </span>
            </div>
          </div>
        </div>

        {bannerMsg && (
          <div className="mb-6 rounded-2xl bg-primary-fixed text-on-primary-fixed px-5 py-3 font-label-md text-sm font-bold flex items-center justify-between shadow-[0_4px_0_#c4e7ff]">
            <span>{bannerMsg}</span>
            <Link href="/cart" className="underline font-extrabold">
              Go to Cart →
            </Link>
          </div>
        )}

        <div className="bg-surface-container-lowest rounded-2xl p-4 mb-8 shadow-[0_8px_0_#c4e7ff] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-outline">
              <Icon name="search" size={20} />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search re-order items (e.g. romper, wipes)..."
              className="w-full pl-11 pr-4 py-2.5 rounded-full bg-surface-container-low text-on-surface placeholder:text-outline font-body-sm text-sm outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition-all"
            />
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 lg:pt-0 border-t lg:border-t-0 border-surface-container">
            <div className="text-left lg:text-right">
              <span className="font-label-sm text-xs text-on-surface-variant block">
                Subtotal ({filteredItems.length} items)
              </span>
              <span className="font-headline-sm text-xl text-on-surface font-bold">
                ₹{Math.round(totalSubtotal).toLocaleString("en-IN")}
              </span>
            </div>
            <button
              type="button"
              id="reorder-all-btn"
              disabled={reorderingAll || filteredItems.length === 0}
              onClick={handleReorderAll}
              className="px-6 py-3 rounded-full bg-[#fe7488] text-white font-label-lg text-sm sm:text-base font-bold shadow-[0_5px_0_#730425] active:translate-y-[2px] active:shadow-[0_3px_0_#730425] disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Icon name="shopping_cart_checkout" size={20} />
              <span>
                {reorderingAll
                  ? "Adding..."
                  : `Reorder All (${filteredItems.length} items • ₹${Math.round(totalSubtotal).toLocaleString("en-IN")})`}
              </span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center font-label-md text-primary font-bold animate-pulse">
            Analyzing your past orders for reorder predictions...
          </div>
        ) : !user ? (
          <div className="rounded-3xl bg-surface-container-lowest p-10 text-center shadow-[0_8px_0_#c4e7ff] space-y-4">
            <div className="w-16 h-16 rounded-full bg-primary-fixed text-primary flex items-center justify-center mx-auto">
              <Icon name="lock" size={32} />
            </div>
            <h2 className="font-headline-md text-xl font-bold text-on-surface">
              Log in to see your Quick Re-Order Pantry
            </h2>
            <p className="font-body-md text-sm text-on-surface-variant max-w-md mx-auto">
              Sign in to view personalized replenishment intervals based on your past orders.
            </p>
            <Link
              href="/login?next=/reorder"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#00668a] text-white font-label-md text-sm font-bold shadow-[0_4px_0_#004965]"
            >
              <span>Sign In</span>
              <Icon name="arrow_forward" size={18} />
            </Link>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-3xl bg-surface-container-lowest p-10 text-center shadow-[0_8px_0_#c4e7ff] space-y-4">
            <div className="w-16 h-16 rounded-full bg-surface-container-low text-primary flex items-center justify-center mx-auto">
              <Icon name="autorenew" size={32} />
            </div>
            <h2 className="font-headline-md text-xl font-bold text-on-surface">
              No recurring essentials found yet
            </h2>
            <p className="font-body-md text-sm text-on-surface-variant max-w-md mx-auto">
              Once you place orders, your frequently purchased baby care and diapering essentials will appear here with predicted restock dates.
            </p>
            <Link
              href="/category/diapering"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#00668a] text-white font-label-md text-sm font-bold shadow-[0_4px_0_#004965]"
            >
              <span>Browse Diapering &amp; Care</span>
              <Icon name="arrow_forward" size={18} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredItems.map((item, idx) => {
              const qty = quantities[item.product_id] || 1;
              const isAdded = !!addedIds[item.product_id];
              const shadowColor = SHADOW_RIMS[idx % SHADOW_RIMS.length];
              const daysUntil = item.days_until_reorder;

              return (
                <article
                  key={item.product_id}
                  style={{ boxShadow: `0 8px 0 ${shadowColor}` }}
                  className="bg-surface-container-lowest rounded-2xl p-4 flex flex-col justify-between hover:-translate-y-1 transition-transform relative group"
                >
                  <div>
                    <Link
                      href={`/product/${item.product_id}`}
                      className="block relative w-full h-44 rounded-2xl overflow-hidden bg-surface-container-low mb-4"
                    >
                      {item.image_url ? (
                        <Image
                          src={item.image_url}
                          alt={item.product_name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-primary">
                          <Icon name="inventory_2" size={40} />
                        </div>
                      )}

                      {item.is_running_low && (
                        <div className="absolute top-2 left-2">
                          <span className="inline-flex items-center gap-1 bg-[#ffebee] text-[#c62828] font-label-sm text-[11px] px-2.5 py-0.5 rounded-full font-bold shadow-sm">
                            <Icon name="warning" size={14} />
                            Running low
                          </span>
                        </div>
                      )}

                      <div className="absolute bottom-2 left-2 bg-surface-container-lowest/90 backdrop-blur-sm px-2.5 py-0.5 rounded-full">
                        <span className="font-label-sm text-[11px] text-on-surface-variant font-bold">
                          Cycle: ~{item.estimated_interval_days}d
                        </span>
                      </div>
                    </Link>

                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-label-sm text-[11px] text-on-surface-variant uppercase font-bold tracking-wider">
                        Next: {item.predicted_reorder_date}
                      </span>
                      <span className="font-label-sm text-xs text-secondary font-bold flex items-center gap-0.5">
                        <Icon name="schedule" size={14} />
                        {daysUntil <= 0 ? "Due now" : `~${daysUntil}d left`}
                      </span>
                    </div>

                    <Link href={`/product/${item.product_id}`}>
                      <h3 className="font-headline-sm text-base font-bold text-on-surface line-clamp-1 hover:text-primary">
                        {item.product_name}
                      </h3>
                    </Link>
                    <p className="font-body-sm text-xs text-on-surface-variant line-clamp-2 mt-0.5 mb-3">
                      {item.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-surface-container">
                    <div className="flex items-baseline justify-between mb-3">
                      <span className="font-headline-md text-lg text-on-surface font-bold">
                        ₹{Number(item.price).toLocaleString("en-IN")}
                      </span>
                      {item.mrp && item.mrp > item.price && (
                        <span className="font-body-sm text-xs text-outline line-through">
                          ₹{Number(item.mrp).toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center bg-surface-container-low rounded-full p-1">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => updateQty(item.product_id, -1)}
                          className="w-7 h-7 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center font-bold hover:bg-surface-variant cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-7 text-center font-label-md text-xs font-bold text-on-surface">
                          {qty}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => updateQty(item.product_id, 1)}
                          className="w-7 h-7 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center font-bold hover:bg-surface-variant cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleReorderSingle(item)}
                        className={`flex-1 py-2 rounded-full font-label-md text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-all ${
                          isAdded
                            ? "bg-primary-fixed text-primary"
                            : "bg-[#fe7488] text-white shadow-[0_4px_0_#730425] active:translate-y-[1px]"
                        }`}
                      >
                        <Icon name={isAdded ? "done_all" : "add_shopping_cart"} size={15} />
                        <span>{isAdded ? "Added" : "Reorder"}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
