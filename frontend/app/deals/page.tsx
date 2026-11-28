"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import SectionHeader from "@/components/ui/SectionHeader";
import ProductCard from "@/components/ProductCard";
import Skeleton from "@/components/ui/Skeleton";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/Icon";
import { api } from "@/lib/api";

type DealsTab = "deals" | "new" | "combos";

function DealsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const tabParam = (searchParams.get("tab") as DealsTab) || "deals";
  const [activeTab, setActiveTab] = useState<DealsTab>(
    tabParam === "new" || tabParam === "combos" ? tabParam : "deals"
  );

  const [products, setProducts] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  // Sync tab with URL
  useEffect(() => {
    const tabFromUrl = searchParams.get("tab") as DealsTab;
    if (tabFromUrl && (tabFromUrl === "deals" || tabFromUrl === "new" || tabFromUrl === "combos")) {
      setActiveTab(tabFromUrl);
    }
  }, [searchParams]);

  useEffect(() => {
    async function loadTabProducts() {
      setLoading(true);
      try {
        let queryParams: any = { limit: 48 };

        if (activeTab === "deals") {
          queryParams.min_discount = 15.0;
          queryParams.sort = "discount";
        } else if (activeTab === "new") {
          queryParams.sort = "newest";
        } else if (activeTab === "combos") {
          queryParams.subcategory = "Combo Packs";
          queryParams.sort = "popular";
        }

        const res = await api.getProductsWithMeta(queryParams);
        if (res && res.data) {
          setProducts(res.data);
          setTotalCount(res.meta?.total ?? res.data.length);
        } else if (Array.isArray(res)) {
          setProducts(res);
          setTotalCount(res.length);
        } else {
          setProducts([]);
          setTotalCount(0);
        }
      } catch (err) {
        console.error("Failed to load deals tab products", err);
        setProducts([]);
        setTotalCount(0);
      } finally {
        setLoading(false);
      }
    }

    loadTabProducts();
  }, [activeTab]);

  const handleTabChange = (newTab: DealsTab) => {
    setActiveTab(newTab);
    router.replace(`/deals?tab=${newTab}`, { scroll: false });
  };

  const getTabConfig = () => {
    switch (activeTab) {
      case "new":
        return {
          eyebrow: "Fresh Arrivals",
          icon: "auto_awesome",
          title: "Newest Catalog Additions",
          subtitle: `Explore ${totalCount} newly stocked milestone essentials, toys, and outfits.`,
          emptyTitle: "No New Arrivals Found",
          emptyDesc: "Check back soon for freshly cataloged essentials.",
        };
      case "combos":
        return {
          eyebrow: "Smart Bundles",
          icon: "inventory_2",
          title: "Value Combo Packs",
          subtitle: `Showing ${totalCount} coordinated multipacks for feeding, bathing, and play.`,
          emptyTitle: "No Combo Packs Found",
          emptyDesc: "No bundle packs currently available in this view.",
        };
      case "deals":
      default:
        return {
          eyebrow: "Special Savings",
          icon: "local_fire_department",
          title: "Top Deals & Curated Offers",
          subtitle: `Featuring ${totalCount} baby staples and Montessori gear discounted 15% to 35% off MRP.`,
          emptyTitle: "No Deals Available",
          emptyDesc: "No items currently meet the 15%+ discount threshold.",
        };
    }
  };

  const tabConfig = getTabConfig();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <SectionHeader
        eyebrow={tabConfig.eyebrow}
        eyebrowIcon={tabConfig.icon}
        title={tabConfig.title}
        subtitle={tabConfig.subtitle}
        actionText="Back to Home"
        actionHref="/"
      />

      {/* Tab Navigation Pill Group */}
      <div className="mt-6 flex items-center gap-2 border-b border-surface-container pb-4 overflow-x-auto">
        <button
          onClick={() => handleTabChange("deals")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full font-label-md text-label-md font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "deals"
              ? "btn-primary-action text-white shadow-[0_3px_0_#004965]"
              : "bg-surface-container-low text-on-surface hover:bg-surface-container shadow-[0_2px_0_#d8e3fb]"
          }`}
          id="tab-deals"
        >
          <Icon name="local_fire_department" size={18} />
          <span>Top Deals (15%+ OFF)</span>
        </button>

        <button
          onClick={() => handleTabChange("new")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full font-label-md text-label-md font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "new"
              ? "btn-primary-action text-white shadow-[0_3px_0_#004965]"
              : "bg-surface-container-low text-on-surface hover:bg-surface-container shadow-[0_2px_0_#d8e3fb]"
          }`}
          id="tab-new"
        >
          <Icon name="auto_awesome" size={18} />
          <span>New Arrivals</span>
        </button>

        <button
          onClick={() => handleTabChange("combos")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full font-label-md text-label-md font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "combos"
              ? "btn-primary-action text-white shadow-[0_3px_0_#004965]"
              : "bg-surface-container-low text-on-surface hover:bg-surface-container shadow-[0_2px_0_#d8e3fb]"
          }`}
          id="tab-combos"
        >
          <Icon name="inventory_2" size={18} />
          <span>Combo Packs</span>
        </button>
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} variant="card" />
          ))}
        </div>
      ) : products.length > 0 ? (
        <div className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <span className="font-label-md text-label-md text-on-surface-variant font-bold" id="deals-count-label">
              {totalCount} Products Available
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {products.map((p, idx) => (
              <ProductCard key={p.id} product={p} index={idx} />
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-8">
          <EmptyState
            iconName={tabConfig.icon}
            title={tabConfig.emptyTitle}
            description={tabConfig.emptyDesc}
            actionText="Browse Home Catalog"
            actionHref="/"
          />
        </div>
      )}
    </div>
  );
}

export default function DealsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-8">
          <Skeleton variant="card" />
        </div>
      }
    >
      <DealsContent />
    </Suspense>
  );
}
