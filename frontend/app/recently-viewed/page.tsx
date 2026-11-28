"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import ProductCard from "@/components/ProductCard";
import EmptyState from "@/components/ui/EmptyState";
import Skeleton from "@/components/ui/Skeleton";
import { getRecentlyViewedIds, clearRecentlyViewed } from "@/lib/recentlyViewed";
import { api } from "@/lib/api";

export default function RecentlyViewedPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedFilter, setSelectedFilter] = useState<string>("all");

  const loadItems = async () => {
    setLoading(true);
    try {
      const ids = getRecentlyViewedIds();
      if (ids.length === 0) {
        setProducts([]);
        setLoading(false);
        return;
      }

      // Fetch products in parallel
      const prods = await Promise.all(
        ids.map((id) => api.getProduct(id).catch(() => null))
      );
      setProducts(prods.filter(Boolean));
    } catch (err) {
      console.error("Failed to load recently viewed items", err);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
    const handleUpdate = () => loadItems();
    window.addEventListener("recently-viewed-updated", handleUpdate);
    return () => window.removeEventListener("recently-viewed-updated", handleUpdate);
  }, []);

  const handleClearHistory = () => {
    clearRecentlyViewed();
    setProducts([]);
  };

  // Filter items by category if selected
  const filteredProducts = products.filter((p) => {
    if (selectedFilter === "all") return true;
    if (selectedFilter === "toys") return p.category_id === 2;
    if (selectedFilter === "clothing") return p.category_id === 1 || p.category_id === 6 || p.category_id === 7;
    if (selectedFilter === "footwear") return p.category_id === 3;
    if (selectedFilter === "bath") return p.category_id === 11 || p.category_id === 4;
    return true;
  });

  return (
    <div className="w-full pt-32 bg-background min-h-screen pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 font-label-sm text-label-sm text-outline">
          <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
            <Icon name="home" size={16} />
            <span>Home</span>
          </Link>
          <Icon name="chevron_right" size={14} />
          <Link href="/account" className="hover:text-primary transition-colors">
            My Account
          </Link>
          <Icon name="chevron_right" size={14} />
          <span className="text-on-surface font-bold">Recently Viewed</span>
        </nav>

        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-surface-container-low px-3 py-1 rounded-full mb-2">
              <Icon name="history" size={16} className="text-primary" />
              <span className="font-label-sm text-label-sm text-primary font-bold">Your Session Footprint</span>
            </div>
            <div className="flex items-baseline gap-3">
              <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight font-bold">
                Recently Viewed Items
              </h1>
              <span className="font-headline-sm text-headline-sm text-on-surface-variant font-bold" id="items-count-badge">
                ({filteredProducts.length} items)
              </span>
            </div>
          </div>

          {products.length > 0 && (
            <button
              onClick={handleClearHistory}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-label-md text-label-md text-secondary bg-surface-container-lowest hover:bg-secondary-fixed transition-all self-start md:self-auto cursor-pointer shadow-[0_3px_0_#ffdadc] active:translate-y-0.5"
              id="clear-all-btn"
            >
              <Icon name="delete_sweep" size={18} />
              <span>Clear history</span>
            </button>
          )}
        </div>

        {/* Filter Pill Group & Trust Badge */}
        {products.length > 0 && (
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2 overflow-x-auto pb-1" id="filter-pill-group">
              {[
                { id: "all", label: `All (${products.length})` },
                { id: "toys", label: "Toys" },
                { id: "clothing", label: "Clothing" },
                { id: "footwear", label: "Footwear" },
                { id: "bath", label: "Bath & Skincare" },
              ].map((filter) => (
                <button
                  key={filter.id}
                  onClick={() => setSelectedFilter(filter.id)}
                  className={`px-4 py-1.5 rounded-full font-label-md text-label-md transition-all cursor-pointer whitespace-nowrap ${
                    selectedFilter === filter.id
                      ? "btn-primary-action text-white shadow-[0_3px_0_#004965]"
                      : "bg-surface-container-lowest text-on-surface-variant hover:text-primary shadow-[0_3px_0_#d8e3fb]"
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1.5 bg-surface-container-low px-3 py-1.5 rounded-full text-label-sm font-bold text-primary">
              <Icon name="verified_user" size={16} />
              <span>Safety info on every product</span>
            </div>
          </div>
        )}

        {/* Products Grid or Empty State */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 pt-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} variant="card" />
            ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 pt-2" id="product-grid">
            {filteredProducts.map((p, idx) => (
              <ProductCard key={p.id} product={p} index={idx} />
            ))}
          </div>
        ) : (
          <div className="mt-8">
            <EmptyState
              iconName="history"
              title="No Recently Viewed Items"
              description="As you browse baby gears, educational toys, and essentials, your viewed items will appear here."
              actionText="Explore Play Catalog"
              actionHref="/"
            />
          </div>
        )}
      </div>
    </div>
  );
}
