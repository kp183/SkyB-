"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { api, getCurrentStoredUser } from "@/lib/api";
import Icon from "@/components/Icon";

interface ChecklistItem {
  id: string;
  sectionId: string;
  title: string;
  recQty: number;
  note: string;
  searchQuery: string;
  fallbackCategory: string;
  product?: any;
}

const SECTIONS = [
  { id: "clothing", title: "Clothing (0-3 Months)", icon: "checkroom", badgeBg: "bg-secondary-fixed text-secondary", tabLabel: "1. Clothing (0-3M)" },
  { id: "feeding", title: "Feeding", icon: "nutrition", badgeBg: "bg-tertiary-fixed text-tertiary-container", tabLabel: "2. Feeding" },
  { id: "bath-skin", title: "Bath & Skincare", icon: "bathtub", badgeBg: "bg-primary-fixed text-primary", tabLabel: "3. Bath & Skincare" },
  { id: "nursery", title: "Nursery & Sleep", icon: "bed", badgeBg: "bg-surface-container-high text-primary", tabLabel: "4. Nursery & Sleep" },
  { id: "health-safety", title: "Health & Safety", icon: "medical_services", badgeBg: "bg-secondary-fixed text-secondary", tabLabel: "5. Health & Safety" },
];

const INITIAL_ITEMS: ChecklistItem[] = [
  { id: "romper", sectionId: "clothing", title: "Organic Cotton Baby Romper", recQty: 2, note: "Soft breathable organic cotton", searchQuery: "romper", fallbackCategory: "boys-fashion" },
  { id: "swaddle", sectionId: "clothing", title: "Breathable Swaddle Blankets", recQty: 1, note: "Gentle muslin weave", searchQuery: "swaddle", fallbackCategory: "nursery" },
  { id: "mittens", sectionId: "clothing", title: "Soft Socks & Booties Set", recQty: 1, note: "Gentle elastic cuffs", searchQuery: "socks", fallbackCategory: "footwear" },
  { id: "bottle", sectionId: "feeding", title: "Anti-Colic Feeding Bottles", recQty: 2, note: "BPA-free silicone nipple", searchQuery: "bottle", fallbackCategory: "feeding" },
  { id: "bibs", sectionId: "feeding", title: "Silicone Waterproof Bibs", recQty: 2, note: "Food-grade silicone", searchQuery: "bib", fallbackCategory: "feeding" },
  { id: "burp", sectionId: "feeding", title: "Organic Cotton Burp Cloths", recQty: 1, note: "Multi-layer absorbency", searchQuery: "cloth", fallbackCategory: "feeding" },
  { id: "wash", sectionId: "bath-skin", title: "Tear-Free Baby Wash & Lotion", recQty: 1, note: "Hypoallergenic gentle formula", searchQuery: "lotion", fallbackCategory: "bath-skincare" },
  { id: "towel", sectionId: "bath-skin", title: "Extra-Soft Hooded Baby Towel", recQty: 2, note: "Plush cotton absorption", searchQuery: "towel", fallbackCategory: "bath-skincare" },
  { id: "crib-sheet", sectionId: "nursery", title: "Fitted Crib Bedding & Blankets", recQty: 2, note: "Soft percale cotton", searchQuery: "blanket", fallbackCategory: "nursery" },
  { id: "soother", sectionId: "nursery", title: "Portable Sound Soother & Night Light", recQty: 1, note: "Calming lullaby tracks", searchQuery: "soother", fallbackCategory: "nursery" },
  { id: "thermometer", sectionId: "health-safety", title: "Digital Baby Care & Thermometer Kit", recQty: 1, note: "Essential infant monitoring", searchQuery: "healthcare", fallbackCategory: "health-safety" },
  { id: "safety-guard", sectionId: "health-safety", title: "Corner Guards & Nail Care Kit", recQty: 1, note: "Smooth rounded safety edges", searchQuery: "safety", fallbackCategory: "health-safety" },
];

const SHADOW_RIM_COLORS = ["#c4e7ff", "#ffdadc", "#ffdf9f"];

export default function NewbornChecklistPage() {
  const [items, setItems] = useState<ChecklistItem[]>(INITIAL_ITEMS);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const [activeTab, setActiveTab] = useState<string>("clothing");
  const [loading, setLoading] = useState(true);
  const [addingAll, setAddingAll] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const getStorageKey = () => {
    const u = getCurrentStoredUser();
    return `skyb_newborn_checklist_${u?.id || "guest"}`;
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem(getStorageKey());
      if (saved) {
        setCheckedIds(JSON.parse(saved));
      }
    } catch {
      // ignore
    }

    async function matchCatalogProducts() {
      setLoading(true);
      try {
        const res = await api.getProductsWithMeta({ limit: 100 });
        const allProds = res.data || [];

        const enriched = INITIAL_ITEMS.map((item, idx) => {
          const q = item.searchQuery.toLowerCase();
          const matched =
            allProds.find((p: any) => p.name?.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q)) ||
            allProds[idx % Math.max(1, allProds.length)];
          return { ...item, product: matched };
        });
        setItems(enriched);
      } catch (err) {
        console.error("Failed to match checklist products:", err);
      } finally {
        setLoading(false);
      }
    }

    matchCatalogProducts();
  }, []);

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(getStorageKey(), JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleAddSingle = async (item: ChecklistItem) => {
    const user = getCurrentStoredUser();
    if (!user) {
      window.location.href = "/login?next=/newborn-checklist";
      return;
    }
    if (!item.product?.id) return;
    try {
      await api.addToCart(item.product.id, item.recQty);
      window.dispatchEvent(new Event("skyb_cart_change"));
      setAddedIds((prev) => ({ ...prev, [item.id]: true }));
      if (!checkedIds[item.id]) toggleCheck(item.id);
    } catch (err: any) {
      alert(err.message || "Could not add item to cart");
    }
  };

  const selectedUnaddedItems = useMemo(() => {
    const chosen = items.filter((it) => checkedIds[it.id] && !addedIds[it.id] && it.product?.id);
    if (chosen.length > 0) return chosen;
    return items.filter((it) => !addedIds[it.id] && it.product?.id);
  }, [items, checkedIds, addedIds]);

  const handleAddAllToCart = async () => {
    const user = getCurrentStoredUser();
    if (!user) {
      window.location.href = "/login?next=/newborn-checklist";
      return;
    }
    if (selectedUnaddedItems.length === 0) return;
    setAddingAll(true);
    setStatusBanner(null);
    const addedNames: string[] = [];
    const skippedNames: string[] = [];
    try {
      for (const item of selectedUnaddedItems) {
        if (Number(item.product.stock_qty ?? 0) <= 0) {
          skippedNames.push(item.product.name || item.title);
          continue;
        }
        await api.addToCart(item.product.id, item.recQty);
        setAddedIds((prev) => ({ ...prev, [item.id]: true }));
        setCheckedIds((prev) => ({ ...prev, [item.id]: true }));
        addedNames.push(item.product.name || item.title);
      }
      window.dispatchEvent(new Event("skyb_cart_change"));
      const parts: string[] = [];
      if (addedNames.length > 0) {
        parts.push(`Added (${addedNames.length}): ${addedNames.join(", ")}`);
      }
      if (skippedNames.length > 0) {
        parts.push(`Skipped out-of-stock (${skippedNames.length}): ${skippedNames.join(", ")}`);
      }
      setStatusBanner(parts.join(" | ") || "No eligible items to add.");
    } catch (err: any) {
      alert(err.message || "Some items could not be added to cart");
    } finally {
      setAddingAll(false);
    }
  };

  const completedCount = items.filter((it) => checkedIds[it.id] || addedIds[it.id]).length;
  const progressPct = Math.round((completedCount / items.length) * 100);
  const remainingItems = items.filter((it) => !(checkedIds[it.id] || addedIds[it.id]));
  const remainingEstimate = remainingItems.reduce(
    (sum, it) => sum + (Number(it.product?.price || 499) * it.recQty),
    0
  );
  const selectedBasketTotal = selectedUnaddedItems.reduce(
    (sum, it) => sum + (Number(it.product?.price || 499) * it.recQty),
    0
  );

  return (
    <div className="w-full bg-background min-h-[calc(100vh-280px)] pb-32">
      <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-on-surface-variant mb-4 font-label-md text-label-md">
          <Link className="text-primary hover:underline" href="/">Home</Link>
          <Icon name="chevron_right" size={16} className="text-outline-variant" />
          <span>Curated Checklists</span>
          <Icon name="chevron_right" size={16} className="text-outline-variant" />
          <span className="text-on-surface font-bold">New Born Checklist</span>
        </nav>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 bg-surface-container-low px-4 py-1 rounded-full mb-2">
              <Icon name="checklist" size={18} className="text-primary" />
              <span className="font-label-sm text-label-sm text-primary uppercase tracking-wide font-bold">
                0 to 90 Days Essentials
              </span>
            </div>
            <h1 className="font-headline-xl text-3xl sm:text-[42px] leading-tight font-bold text-primary tracking-tight">
              The Essential New Born Checklist
            </h1>
            <p className="font-body-lg text-base sm:text-lg text-on-surface-variant mt-1 leading-relaxed">
              Everything your newborn needs for their first 90 days. Organized for expectant and new parents.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-surface-container-lowest px-4 py-2 rounded-full shadow-[0_4px_0_#d5e3fc] self-start md:self-auto">
            <Icon name="shield" size={20} className="text-primary" />
            <span className="font-label-md text-label-md text-primary font-bold">
              Safety info on every product
            </span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl p-6 mb-8 shadow-[0_8px_0_#c4e7ff] relative overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Icon name="task_alt" size={24} className="text-primary" />
                  <span className="font-headline-sm text-lg font-bold text-on-surface">
                    Your Nursery Preparation Progress
                  </span>
                </div>
                <span className="font-label-lg text-sm sm:text-base font-bold text-primary bg-primary-fixed px-4 py-1 rounded-full">
                  {completedCount} of {items.length} essentials checked ({progressPct}%)
                </span>
              </div>
              <div className="w-full bg-surface-container-low h-6 rounded-full p-1 shadow-inner relative overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#00668a] to-[#38bdf8] transition-all duration-500 ease-out"
                  style={{ width: `${Math.max(4, progressPct)}%` }}
                ></div>
              </div>
              <div className="flex items-center justify-between mt-2 font-label-sm text-xs text-on-surface-variant font-bold">
                <span>Check off items you already own or add directly to cart</span>
                <span>{remainingItems.length} remaining</span>
              </div>
            </div>

            <div className="lg:col-span-4 bg-surface-container-low p-4 rounded-2xl flex flex-col justify-center">
              <span className="font-label-sm text-xs uppercase text-on-surface-variant tracking-wider font-bold">
                Remaining Essentials Estimate
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-headline-lg text-2xl sm:text-3xl text-on-surface font-bold">
                  ₹{Math.round(remainingEstimate).toLocaleString("en-IN")}
                </span>
                <span className="font-body-sm text-xs text-on-surface-variant">
                  for {remainingItems.length} items
                </span>
              </div>
              <p className="font-body-sm text-xs text-outline mt-1">
                Prices match live catalog listings.
              </p>
            </div>
          </div>
        </div>

        {statusBanner && (
          <div className="mb-6 rounded-2xl bg-primary-fixed text-on-primary-fixed px-5 py-3 font-label-md text-sm font-bold flex items-center justify-between shadow-[0_4px_0_#c4e7ff]">
            <span>{statusBanner}</span>
            <Link href="/cart" className="underline font-extrabold">
              View Cart →
            </Link>
          </div>
        )}

        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-8">
          {SECTIONS.map((sec) => (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              onClick={() => setActiveTab(sec.id)}
              className={`px-4 py-2 rounded-full font-label-md text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                activeTab === sec.id
                  ? "bg-[#00668a] text-white shadow-[0_4px_0_#004965]"
                  : "bg-surface-container-lowest text-on-surface hover:bg-surface-container-low shadow-[0_3px_0_#d5e3fc]"
              }`}
            >
              {sec.tabLabel}
            </a>
          ))}
        </div>

        {loading ? (
          <div className="py-12 text-center font-label-md text-primary font-bold animate-pulse">
            Loading newborn checklist essentials...
          </div>
        ) : (
          <div className="space-y-10">
            {SECTIONS.map((sec) => {
              const sectionItems = items.filter((it) => it.sectionId === sec.id);
              const doneInSec = sectionItems.filter((it) => checkedIds[it.id] || addedIds[it.id]).length;

              return (
                <section key={sec.id} id={sec.id} className="space-y-4 scroll-mt-32">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${sec.badgeBg}`}>
                        <Icon name={sec.icon} size={20} />
                      </div>
                      <h2 className="font-headline-md text-xl sm:text-2xl font-bold text-on-surface">
                        {sec.title}
                      </h2>
                    </div>
                    <span className="font-label-sm text-xs font-bold text-on-surface-variant">
                      {doneInSec} of {sectionItems.length} Checked
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {sectionItems.map((item, idx) => {
                      const isChecked = !!checkedIds[item.id];
                      const isAdded = !!addedIds[item.id];
                      const shadowColor = SHADOW_RIM_COLORS[idx % SHADOW_RIM_COLORS.length];
                      const prod = item.product;

                      return (
                        <div
                          key={item.id}
                          style={{ boxShadow: `0 8px 0 ${shadowColor}` }}
                          className="bg-surface-container-lowest p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all"
                        >
                          <div className="flex items-start md:items-center gap-4">
                            <button
                              type="button"
                              aria-label={`Toggle ${item.title}`}
                              onClick={() => toggleCheck(item.id)}
                              className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 mt-0.5 md:mt-0 cursor-pointer transition-all ${
                                isChecked
                                  ? "bg-[#fe7488] text-white"
                                  : "bg-surface-container-lowest shadow-[inset_0_0_0_2.5px_#38bdf8]"
                              }`}
                            >
                              {isChecked && <Icon name="check" size={18} />}
                            </button>

                            <Link
                              href={prod?.id ? `/product/${prod.id}` : "/category/all"}
                              className="w-16 h-16 rounded-2xl object-cover bg-surface-container-low shrink-0 overflow-hidden flex items-center justify-center"
                            >
                              {prod?.image_url ? (
                                <Image
                                  src={prod.image_url}
                                  alt={prod.name || item.title}
                                  width={64}
                                  height={64}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Icon name={sec.icon} size={24} className="text-primary" />
                              )}
                            </Link>

                            <div>
                              <Link href={prod?.id ? `/product/${prod.id}` : "/category/all"}>
                                <h3 className="font-label-lg text-base font-bold text-on-surface hover:text-primary transition-colors">
                                  {prod?.name || item.title}
                                </h3>
                              </Link>
                              <div className="flex flex-wrap items-center gap-2 mt-1">
                                <span className="font-body-sm text-xs text-on-surface-variant">
                                  Rec. Qty: {item.recQty}
                                </span>
                                <span className="text-outline-variant">•</span>
                                <span className="font-label-sm text-xs text-primary bg-surface-container-low px-2 py-0.5 rounded-full font-bold">
                                  {item.note}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between md:justify-end gap-4 ml-11 md:ml-0">
                            <span className="font-headline-sm text-lg text-on-surface font-bold">
                              ₹{Number(prod?.price || 499).toLocaleString("en-IN")}
                            </span>
                            {isAdded ? (
                              <span className="inline-flex items-center gap-1 font-label-md text-xs font-bold text-primary bg-primary-fixed px-4 py-2 rounded-full">
                                <Icon name="done_all" size={16} /> Added
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleAddSingle(item)}
                                className="px-5 py-2 rounded-full bg-[#fe7488] text-white font-label-md text-sm font-bold shadow-[0_5px_0_#730425] active:translate-y-[2px] active:shadow-[0_3px_0_#730425] flex items-center gap-1 cursor-pointer"
                              >
                                <Icon name="add" size={18} /> Add
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      <aside aria-label="Selected Items Summary" className="fixed bottom-16 md:bottom-4 left-0 right-0 z-40 px-4 pointer-events-none">
        <div className="max-w-[1280px] mx-auto flex justify-end">
          <div className="w-full lg:w-auto bg-surface-container-lowest border-2 border-[#c4e7ff] p-4 rounded-2xl shadow-[0_12px_32px_rgba(0,102,138,0.18)] pointer-events-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-primary-fixed flex items-center justify-center text-primary shrink-0">
                <Icon name="shopping_bag" size={22} />
              </div>
              <div>
                <div className="font-label-sm text-xs uppercase text-on-surface-variant font-bold">
                  Checklist Basket
                </div>
                <div className="font-headline-sm text-base text-on-surface font-bold">
                  {selectedUnaddedItems.length} items ready •{" "}
                  <span className="text-primary">₹{Math.round(selectedBasketTotal).toLocaleString("en-IN")}</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              id="add-all-checklist-btn"
              disabled={addingAll || selectedUnaddedItems.length === 0}
              onClick={handleAddAllToCart}
              className="w-full sm:w-auto px-6 py-3 rounded-full bg-[#fe7488] text-white font-label-lg text-sm sm:text-base font-bold shadow-[0_5px_0_#730425] active:translate-y-[2px] active:shadow-[0_3px_0_#730425] disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Icon name="add_shopping_cart" size={20} />
              <span>
                {addingAll
                  ? "Adding..."
                  : `Add All to Cart (₹${Math.round(selectedBasketTotal).toLocaleString("en-IN")})`}
              </span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
