"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import Icon from "@/components/Icon";

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  // Create form state
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "flat">("percent");
  const [discountValue, setDiscountValue] = useState<number>(15);
  const [minOrderValue, setMinOrderValue] = useState<string>("500");
  const [active, setActive] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  async function loadCoupons() {
    setLoading(true);
    try {
      const data = await api.getCoupons();
      setCoupons(data || []);
    } catch (err) {
      console.error("Failed to load coupons:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCoupons();
  }, []);

  const filteredCoupons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return coupons.filter((c) => {
      if (statusFilter === "active" && !c.active) return false;
      if (statusFilter === "inactive" && c.active) return false;
      if (q && !c.code?.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [coupons, searchQuery, statusFilter]);

  const activeCount = coupons.filter((c) => c.active).length;
  const inactiveCount = coupons.length - activeCount;

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode || cleanCode.length < 3) {
      setFormError("Coupon code must be at least 3 characters.");
      return;
    }
    if (discountValue <= 0) {
      setFormError("Discount value must be greater than 0.");
      return;
    }
    setSubmitting(true);
    try {
      await api.createCoupon({
        code: cleanCode,
        discount_type: discountType,
        discount_value: Number(discountValue),
        min_order_value: minOrderValue ? Number(minOrderValue) : null,
        active,
      });
      setCode("");
      setFormSuccess(`Coupon ${cleanCode} created!`);
      await loadCoupons();
    } catch (err: any) {
      setFormError(err.message || "Failed to create coupon");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (coupon: any) => {
    try {
      await api.updateCoupon(coupon.id, { active: !coupon.active });
      await loadCoupons();
    } catch (err: any) {
      alert(err.message || "Could not update coupon status");
    }
  };

  const handleCopy = (c: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(c);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Top Hero & Real Stats */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="px-3 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-xs font-bold uppercase tracking-wider">
              Marketing Desk
            </span>
            <span className="text-outline font-label-sm text-xs">• Campaign Rewards</span>
          </div>
          <h1 className="font-headline-xl text-2xl sm:text-3xl font-extrabold text-on-surface">
            Coupons &amp; Deals
          </h1>
          <p className="font-body-md text-sm text-on-surface-variant">
            Manage storewide discount codes. Bargained cart items remain exempt from coupon stacking.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-3">
          <div className="flex items-center gap-3 bg-surface-container-lowest px-4 py-2.5 rounded-2xl shadow-[0_4px_0_#c3e8ff]">
            <div className="w-9 h-9 rounded-full bg-primary-fixed flex items-center justify-center text-primary">
              <Icon name="loyalty" size={18} />
            </div>
            <div>
              <span className="font-headline-sm text-lg font-extrabold text-primary leading-none block">
                {coupons.length}
              </span>
              <span className="font-label-sm text-[11px] text-outline">Total Coupons</span>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-surface-container-lowest px-4 py-2.5 rounded-2xl shadow-[0_4px_0_#ffdadc]">
            <div className="w-9 h-9 rounded-full bg-secondary-fixed flex items-center justify-center text-secondary">
              <Icon name="check_circle" size={18} />
            </div>
            <div>
              <span className="font-headline-sm text-lg font-extrabold text-secondary leading-none block">
                {activeCount}
              </span>
              <span className="font-label-sm text-[11px] text-outline">Active</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main 12-Col Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Coupons List (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="bg-surface-container-lowest p-4 rounded-2xl shadow-[0_4px_0_#d5e3fc] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-outline">
                <Icon name="search" size={18} />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search coupon code..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-surface-container-low text-on-surface placeholder:text-outline font-body-sm text-sm focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {[
                { key: "all", label: `All (${coupons.length})` },
                { key: "active", label: `Active (${activeCount})` },
                { key: "inactive", label: `Inactive (${inactiveCount})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key as any)}
                  className={`px-3 py-1.5 rounded-full font-label-md text-xs font-bold cursor-pointer transition-all ${
                    statusFilter === tab.key
                      ? "bg-[#00668a] text-white shadow-[0_3px_0_#004965]"
                      : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-on-surface-variant animate-pulse">
              Loading coupons...
            </div>
          ) : filteredCoupons.length === 0 ? (
            <div className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-[0_6px_0_#d5e3fc] text-sm text-on-surface-variant">
              No coupons match your filter.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredCoupons.map((c, idx) => {
                const isPercent = c.discount_type === "percent" || c.discount_type === "percentage";
                const rim = idx % 2 === 0 ? "#c4e7ff" : "#ffdadc";
                return (
                  <div
                    key={c.id}
                    style={{ boxShadow: `0 8px 0 ${rim}` }}
                    className="bg-surface-container-lowest p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-surface-container"
                  >
                    <div className="flex items-start gap-4">
                      <div
                        className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center shrink-0 ${
                          isPercent ? "bg-secondary-fixed text-secondary" : "bg-primary-fixed text-primary"
                        }`}
                      >
                        <Icon name={isPercent ? "percent" : "currency_rupee"} size={22} />
                        <span className="font-label-sm text-[10px] font-extrabold uppercase">
                          {isPercent ? "Percent" : "Flat"}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-headline-md text-lg font-extrabold text-primary tracking-wider">
                            {c.code}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant font-label-sm text-xs font-bold">
                            {isPercent ? `${c.discount_value}% OFF` : `₹${c.discount_value} OFF`}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-label-sm text-xs font-bold ${
                              c.active
                                ? "bg-primary-fixed text-on-primary-fixed"
                                : "bg-surface-container text-outline"
                            }`}
                          >
                            {c.active ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <p className="font-body-sm text-xs text-on-surface-variant">
                          {c.min_order_value
                            ? `Minimum non-bargained order: ₹${Number(c.min_order_value).toLocaleString("en-IN")}`
                            : "No minimum order requirement"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopy(c.code)}
                        title="Copy code"
                        className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-primary hover:bg-primary-fixed cursor-pointer"
                      >
                        <Icon name="content_copy" size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(c)}
                        className={`px-4 py-1.5 rounded-full font-label-sm text-xs font-bold cursor-pointer ${
                          c.active
                            ? "bg-surface-container text-on-surface hover:bg-secondary-fixed hover:text-secondary"
                            : "bg-[#00668a] text-white shadow-[0_2px_0_#004965]"
                        }`}
                      >
                        {c.active ? "Disable" : "Activate"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Create Coupon Form (5 cols) */}
        <div className="lg:col-span-5 bg-surface-container-lowest p-6 rounded-2xl shadow-[0_8px_0_#ffdf9f] border border-surface-container space-y-4">
          <div className="flex items-center gap-2 border-b border-surface-container pb-3">
            <div className="w-9 h-9 rounded-full bg-tertiary-fixed text-tertiary flex items-center justify-center">
              <Icon name="add_circle" size={20} />
            </div>
            <h2 className="font-headline-sm text-lg font-bold text-on-surface">Create New Coupon</h2>
          </div>

          {formError && (
            <div className="rounded-xl bg-error-container p-3 text-on-error-container text-xs font-bold">
              {formError}
            </div>
          )}
          {formSuccess && (
            <div className="rounded-xl bg-primary-fixed p-3 text-on-primary-fixed text-xs font-bold">
              {formSuccess}
            </div>
          )}

          <form onSubmit={handleCreateCoupon} className="space-y-4">
            <div>
              <label className="block font-label-md text-xs font-bold text-on-surface mb-1">
                Promo Code
              </label>
              <input
                type="text"
                id="coupon-code-input"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                required
                placeholder="e.g. SKYB20"
                className="w-full rounded-full border border-surface-container-high px-4 py-2.5 bg-surface-container-low font-label-md text-sm uppercase tracking-wider focus:outline-none focus:border-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-label-md text-xs font-bold text-on-surface mb-1">
                  Discount Type
                </label>
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as any)}
                  className="w-full rounded-full border border-surface-container-high px-3 py-2.5 bg-surface-container-low text-sm font-bold"
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Flat Amount (₹)</option>
                </select>
              </div>

              <div>
                <label className="block font-label-md text-xs font-bold text-on-surface mb-1">
                  Value ({discountType === "percent" ? "%" : "₹"})
                </label>
                <input
                  type="number"
                  id="coupon-value-input"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(Number(e.target.value))}
                  required
                  min={1}
                  className="w-full rounded-full border border-surface-container-high px-4 py-2.5 bg-surface-container-low text-sm font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block font-label-md text-xs font-bold text-on-surface mb-1">
                Min Order Value (₹, optional)
              </label>
              <input
                type="number"
                value={minOrderValue}
                onChange={(e) => setMinOrderValue(e.target.value)}
                placeholder="e.g. 500"
                className="w-full rounded-full border border-surface-container-high px-4 py-2.5 bg-surface-container-low text-sm"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-sm font-bold text-on-surface">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="w-4 h-4 accent-[#00668a]"
              />
              <span>Activate immediately</span>
            </label>

            <button
              type="submit"
              id="create-coupon-submit-btn"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-[#fe7488] text-white font-label-lg text-sm font-bold shadow-[0_5px_0_#730425] active:translate-y-[2px] active:shadow-[0_3px_0_#730425] hover:brightness-105 transition-all cursor-pointer"
            >
              {submitting ? "Creating..." : "Create Coupon"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
