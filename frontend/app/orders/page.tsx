"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import Icon from "@/components/Icon";

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOrders() {
      try {
        const data = await api.getOrders();
        setOrders(data || []);
      } catch (err: any) {
        if (err.status === 401) window.location.href = "/login";
      } finally {
        setLoading(false);
      }
    }
    loadOrders();
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "placed":
      case "confirmed":
      case "delivered":
        return "bg-primary-fixed text-on-primary-fixed shadow-[0_1px_0_#7bd0ff]";
      case "pending_payment":
        return "bg-tertiary-fixed text-on-tertiary-fixed shadow-[0_1px_0_#f9bd22]";
      case "payment_failed":
      case "cancelled":
        return "bg-secondary-fixed text-on-secondary-fixed shadow-[0_1px_0_#fe7488]";
      default:
        return "bg-surface-container text-on-surface";
    }
  };

  const formatOrderStatus = (status: string) => {
    switch ((status || "").toLowerCase()) {
      case "pending_payment":
        return "Payment Pending";
      case "payment_failed":
        return "Payment Failed";
      case "placed":
        return "Placed";
      case "confirmed":
        return "Confirmed";
      case "shipped":
        return "Shipped";
      case "delivered":
        return "Delivered";
      case "cancelled":
        return "Cancelled";
      default:
        return status ? status.replace("_", " ") : "Placed";
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-on-surface-variant animate-pulse">
        Loading your order history...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-low text-on-surface hover:bg-surface-container text-xs sm:text-sm font-bold shadow-[0_2px_0_#bdc8d1] transition-all"
      >
        <Icon name="arrow_back" size={16} />
        <span>Back to Store</span>
      </Link>

      <h1 className="text-xl sm:text-2xl font-bold text-on-surface flex items-center gap-2.5">
        <Icon name="inventory_2" className="text-primary shrink-0" size={28} />
        <span>My Orders</span>
      </h1>

      {orders.length === 0 ? (
        <div className="rounded-2xl bg-surface-container-lowest p-8 sm:p-12 text-center space-y-4 shadow-[0_8px_0_#bdc8d1]">
          <div className="w-16 h-16 rounded-full bg-surface-container-low flex items-center justify-center mx-auto text-primary">
            <Icon name="receipt_long" size={36} />
          </div>
          <p className="font-bold text-lg sm:text-xl text-on-surface">No orders placed yet!</p>
          <p className="text-sm text-on-surface-variant max-w-sm mx-auto">
            Your order history will appear here once you complete your first purchase.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-[#00668a] text-white px-6 py-3 font-bold text-sm sm:text-base shadow-[0_4px_0_#004965] transition-all"
          >
            <span>Browse Products</span>
            <Icon name="arrow_forward" size={18} />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order, idx) => {
            const shadowColor = idx % 2 === 0 ? "#c4e7ff" : "#ffdadc";
            return (
              <div
                key={order.id}
                className="rounded-2xl bg-surface-container-lowest p-5 sm:p-6 space-y-4 transition-all"
                style={{ boxShadow: `0 8px 0 ${shadowColor}` }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-container-high pb-3">
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-on-surface">
                      Order #{order.id}
                    </h3>
                    <p className="text-xs text-on-surface-variant flex items-center gap-1 mt-0.5">
                      <Icon name="schedule" size={14} className="shrink-0" />
                      <span>{new Date(order.created_at).toLocaleString()}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${getStatusBadge(
                        order.status
                      )}`}
                    >
                      {formatOrderStatus(order.status)}
                    </span>
                    <span className="text-lg sm:text-xl font-extrabold text-primary">
                      ₹{Number(order.total_amount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                {/* Items in order */}
                <div className="space-y-2">
                  {order.items?.map((item: any) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between text-xs sm:text-sm py-1"
                    >
                      <span className="text-on-surface font-medium">
                        {item.product_name} × {item.quantity}{" "}
                        {item.size_at_purchase ? `(Size: ${item.size_at_purchase})` : ""}
                      </span>
                      <span className="font-bold text-on-surface">
                        ₹{Number(item.subtotal).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-surface-container-high pt-3 text-[11px] text-on-surface-variant flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div>
                    <span>Shipping to: {order.delivery_address}</span>
                    {order.discount_applied > 0 && (
                      <span className="block text-primary font-bold">
                        Saved: ₹{Number(order.discount_applied).toFixed(2)} with coupon {order.applied_coupon_code}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/orders/${order.id}`}
                      className="px-4 py-1.5 rounded-full bg-[#00668a] text-white font-label-sm text-xs font-bold shadow-[0_3px_0_#004965]"
                    >
                      Track Order
                    </Link>
                    <Link
                      href={`/orders/${order.id}/confirmation`}
                      className="px-4 py-1.5 rounded-full bg-surface-container text-on-surface font-label-sm text-xs font-bold shadow-[0_2px_0_#bdc8d1]"
                    >
                      Details
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
