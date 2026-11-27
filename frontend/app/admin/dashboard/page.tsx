"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import Icon from "@/components/Icon";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [chartData, setChartData] = useState<any[]>([]);
  const [days, setDays] = useState<number>(14);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadStats() {
      try {
        const [data, chart] = await Promise.all([
          api.getAdminDashboard(),
          api.getAdminChartData(days).catch(() => []),
        ]);
        setStats(data);
        setChartData(chart || []);
      } catch (err: any) {
        if (err.status === 403 || err.status === 401) {
          setError("Admin access required. Please login with an administrator account.");
        } else {
          setError(err.message || "Failed to load dashboard stats");
        }
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, [days]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center font-body-md text-body-md text-on-surface-variant animate-pulse">
        Loading skyB administrative operations...
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
        <div className="rounded-2xl bg-surface-container-lowest p-8 shadow-[0_8px_0_#fe7488] space-y-4 border border-secondary-container">
          <div className="w-12 h-12 rounded-full bg-secondary-fixed text-secondary flex items-center justify-center mx-auto">
            <Icon name="lock" size={24} />
          </div>
          <p className="text-base sm:text-lg font-bold text-secondary">{error}</p>
          <Link
            href="/login"
            className="inline-block rounded-full bg-primary text-on-primary px-6 py-2.5 text-sm sm:text-base font-bold shadow-[0_3px_0_#004965] hover:bg-on-primary-container"
          >
            Sign in as Admin
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-surface-container-high pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-tertiary-fixed text-on-tertiary-fixed px-3 py-0.5 font-label-sm text-label-sm font-bold shadow-[0_1px_0_#f9bd22]">
              Admin Operations
            </span>
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              Academic Demonstration
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface mt-1">
            Store Performance &amp; Operations
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/products"
            className="rounded-full bg-surface-container-lowest border border-surface-container-high px-4 py-2 font-label-md text-label-md text-on-surface hover:bg-surface-container shadow-[0_2px_0_#bdc8d1] flex items-center gap-1.5"
          >
            <Icon name="inventory_2" size={18} />
            <span>Manage Products</span>
          </Link>
          <Link
            href="/admin/orders"
            className="rounded-full bg-primary text-on-primary px-4 py-2 font-label-md text-label-md shadow-[0_3px_0_#004965] hover:bg-on-primary-container flex items-center gap-1.5"
          >
            <Icon name="receipt_long" size={18} />
            <span>Manage Orders</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="rounded-2xl bg-surface-container-lowest p-6 shadow-[0_6px_0_#c4e7ff] space-y-2 border border-surface-container-high">
          <div className="flex items-center justify-between text-primary">
            <span className="font-label-sm text-label-sm font-bold uppercase tracking-wider text-on-surface-variant">
              Total Revenue
            </span>
            <Icon name="payments" size={24} />
          </div>
          <p className="text-2xl sm:text-3xl text-primary font-extrabold">
            ₹{stats?.total_revenue?.toFixed(2)}
          </p>
          <p className="font-label-sm text-[11px] text-on-surface-variant">
            Confirmed &amp; Placed Orders
          </p>
        </div>

        <div className="rounded-2xl bg-surface-container-lowest p-6 shadow-[0_6px_0_#ffdadc] space-y-2 border border-surface-container-high">
          <div className="flex items-center justify-between text-secondary">
            <span className="font-label-sm text-label-sm font-bold uppercase tracking-wider text-on-surface-variant">
              Total Orders
            </span>
            <Icon name="shopping_bag" size={24} />
          </div>
          <p className="text-2xl sm:text-3xl text-on-surface font-extrabold">
            {stats?.total_orders}
          </p>
          <p className="font-label-sm text-[11px] text-on-surface-variant">
            Across all lifecycle states
          </p>
        </div>

        <div className="rounded-2xl bg-surface-container-lowest p-6 shadow-[0_6px_0_#ffdf9f] space-y-2 border border-surface-container-high">
          <div className="flex items-center justify-between text-tertiary">
            <span className="font-label-sm text-label-sm font-bold uppercase tracking-wider text-on-surface-variant">
              Low Stock Alerts
            </span>
            <Icon name="warning" size={24} />
          </div>
          <p className="text-2xl sm:text-3xl text-on-surface font-extrabold">
            {stats?.low_stock_count}
          </p>
          <p className="font-label-sm text-[11px] text-tertiary font-bold">
            Stock ≤ 5 units remaining
          </p>
        </div>

        <div className="rounded-2xl bg-surface-container-lowest p-6 shadow-[0_6px_0_#bdc8d1] space-y-2 border border-surface-container-high">
          <div className="flex items-center justify-between text-primary">
            <span className="font-label-sm text-label-sm font-bold uppercase tracking-wider text-on-surface-variant">
              Registered Parents
            </span>
            <Icon name="group" size={24} />
          </div>
          <p className="text-2xl sm:text-3xl text-on-surface font-extrabold">
            {stats?.total_customers}
          </p>
          <p className="font-label-sm text-[11px] text-on-surface-variant">
            Customer Accounts
          </p>
        </div>
      </div>

      {/* Revenue & Order Activity Chart */}
      <div className="rounded-2xl bg-surface-container-lowest p-6 shadow-[0_8px_0_#c4e7ff] border border-surface-container-high space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-on-surface flex items-center gap-2">
              <Icon name="bar_chart" size={22} className="text-primary" />
              <span>Store Revenue &amp; Orders ({days} Days)</span>
            </h2>
            <p className="font-body-sm text-xs text-on-surface-variant">
              Real-time aggregation across placed, confirmed, shipped, and delivered orders
            </p>
          </div>
          <div className="flex items-center bg-surface-container-low rounded-full p-1">
            {[7, 14, 30].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`px-3 py-1 rounded-full font-label-sm text-xs font-bold cursor-pointer transition-all ${
                  days === d
                    ? "bg-[#00668a] text-white shadow-[0_2px_0_#004965]"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {d} Days
              </button>
            ))}
          </div>
        </div>

        {chartData.length > 0 ? (
          <div className="pt-2">
            {(() => {
              const maxRev = Math.max(1, ...chartData.map((c) => Number(c.revenue || 0)));
              return (
                <div className="flex items-end gap-1.5 sm:gap-2 h-44 pt-4 border-b border-surface-container">
                  {chartData.map((point) => {
                    const rev = Number(point.revenue || 0);
                    const pct = Math.max(4, Math.round((rev / maxRev) * 100));
                    return (
                      <div
                        key={point.date}
                        title={`${point.date}: ₹${rev.toLocaleString("en-IN")} (${point.order_count} orders)`}
                        className="flex-1 flex flex-col items-center justify-end h-full group"
                      >
                        <div
                          className="w-full max-w-[28px] rounded-t-lg bg-[#00668a] group-hover:bg-[#fe7488] transition-colors"
                          style={{ height: `${pct}%` }}
                        />
                        <span className="text-[9px] text-outline mt-1 hidden sm:block">
                          {point.date.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        ) : (
          <p className="text-sm text-on-surface-variant">No chart telemetry available yet.</p>
        )}
      </div>

      {/* Low Stock Items Alert Box */}
      {stats?.low_stock_items?.length > 0 && (
        <div className="rounded-2xl bg-tertiary-fixed p-6 space-y-3 shadow-[0_6px_0_#f9bd22] border border-tertiary">
          <h2 className="text-base sm:text-lg font-bold text-on-tertiary-fixed flex items-center gap-2">
            <Icon name="warning" size={20} />
            <span>Inventory Replenishment Alert</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {stats.low_stock_items.map((item: any) => (
              <div
                key={item.id}
                className="rounded-xl bg-surface-container-lowest p-3 font-body-sm text-body-sm flex justify-between items-center shadow-sm"
              >
                <span className="font-bold text-on-surface truncate">{item.name}</span>
                <span className="font-bold text-secondary bg-secondary-fixed px-2.5 py-0.5 rounded-full text-[11px]">
                  {item.stock_qty} left
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
