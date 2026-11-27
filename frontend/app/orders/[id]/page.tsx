"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Icon from "@/components/Icon";
import Skeleton from "@/components/ui/Skeleton";
import { api } from "@/lib/api";

interface TrackOrderPageProps {
  params: Promise<{ id: string }>;
}

export default function TrackOrderPage({ params }: TrackOrderPageProps) {
  const { id } = use(params);
  const [order, setOrder] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadOrder() {
      setLoading(true);
      try {
        const orderId = Number(id);
        if (!isNaN(orderId)) {
          const orderData = await api.getOrder(orderId);
          setOrder(orderData);
        }
      } catch (err) {
        console.error("Failed to load track order details:", err);
      } finally {
        setLoading(false);
      }
    }
    loadOrder();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-12 pt-36 space-y-6">
        <Skeleton variant="rectangular" className="h-32 w-full rounded-2xl" />
        <Skeleton variant="card" />
      </div>
    );
  }

  const formattedDate = order?.created_at
    ? new Date(order.created_at).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Today";

  const totalAmount = order?.total_amount ? Number(order.total_amount).toFixed(2) : "0.00";
  const items = order?.items || [];
  const statusStr = (order?.status || "placed").toLowerCase();
  const isDelivered = statusStr === "delivered";
  const isShipped = statusStr === "shipped";
  const isConfirmed = statusStr === "confirmed";

  return (
    <div className="w-full pt-32 md:pt-36 bg-background min-h-screen pb-16">
      <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 flex flex-col gap-6">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-on-surface-variant font-label-md text-label-md pt-2">
          <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
            <Icon name="home" size={16} />
            <span>Home</span>
          </Link>
          <span className="text-outline-variant">/</span>
          <Link href="/account" className="hover:text-primary transition-colors">
            My Account
          </Link>
          <span className="text-outline-variant">/</span>
          <Link href="/orders" className="hover:text-primary transition-colors">
            Orders
          </Link>
          <span className="text-outline-variant">/</span>
          <span className="font-bold text-primary bg-surface-container-high px-2 py-0.5 rounded-full">
            #{id}
          </span>
        </nav>

        {/* 1. Header Card with Tracking Status (Stitch 1:1) */}
        <div className="rounded-2xl p-6 sm:p-8 bg-surface-container-lowest shadow-[0_8px_0_#c4e7ff] border border-surface-container flex flex-col gap-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-low rounded-xl p-5">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="bg-secondary-container text-on-secondary px-3 py-0.5 rounded-full font-label-sm text-label-sm uppercase tracking-wide font-extrabold">
                  {order?.status ? order.status.replace("_", " ").toUpperCase() : "PLACED"}
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant font-bold">
                  Courier Partner: ExpressWing India
                </span>
              </div>
              <h1 className="font-headline-lg text-headline-lg text-primary font-bold tracking-tight">
                Order #{id}
              </h1>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Estimated Delivery: <strong className="text-primary font-bold">Tomorrow by 4:00 PM</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/orders"
                className="bg-surface-container-high text-primary hover:bg-surface-container-highest px-5 py-2.5 rounded-full font-label-md text-label-md flex items-center gap-1.5 transition-colors font-bold shadow-[0_2px_0_#bfc8ce]"
              >
                <Icon name="arrow_back" size={18} />
                <span>Back to Orders</span>
              </Link>
            </div>
          </div>

          {/* Stepper with animated connecting progress bar */}
          <div className="relative w-full px-2 pt-2 pb-4">
            <div className="hidden md:flex justify-between items-center relative z-10">
              {/* Step 1 */}
              <div className="flex flex-col items-center text-center w-1/4">
                <div className="w-12 h-12 rounded-full bg-[#00668a] text-white flex items-center justify-center font-bold mb-2 shadow-md">
                  <Icon name="check" size={24} className="text-white" />
                </div>
                <span className="font-label-md text-label-md text-primary font-bold">Placed</span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">{formattedDate}</span>
              </div>

              {/* Step 2 */}
              <div className="flex flex-col items-center text-center w-1/4">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center font-bold mb-2 shadow-md ${
                    isConfirmed || isShipped || isDelivered ? "bg-[#00668a] text-white" : "bg-surface-container text-outline"
                  }`}
                >
                  <Icon name="check" size={24} className={isConfirmed || isShipped || isDelivered ? "text-white" : "text-outline"} />
                </div>
                <span className={`font-label-md text-label-md font-bold ${isConfirmed || isShipped || isDelivered ? "text-primary" : "text-on-surface"}`}>
                  Confirmed
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">In Hub</span>
              </div>

              {/* Step 3 */}
              <div className="flex flex-col items-center text-center w-1/4 relative">
                <div
                  className={`w-14 h-14 rounded-full flex items-center justify-center mb-2 shadow-lg ${
                    isShipped || isDelivered ? "bg-[#00668a] text-white" : "bg-surface-container text-outline"
                  }`}
                >
                  <Icon name="local_shipping" size={28} className={isShipped || isDelivered ? "text-white animate-pulse" : "text-outline"} />
                </div>
                <span className={`font-label-md text-label-md font-extrabold uppercase tracking-wide ${isShipped || isDelivered ? "text-primary" : "text-on-surface"}`}>
                  Shipped
                </span>
                <span className="font-body-sm text-body-sm text-primary font-bold">In Transit</span>
              </div>

              {/* Step 4 */}
              <div className="flex flex-col items-center text-center w-1/4">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center font-bold mb-2 ${
                    isDelivered ? "bg-[#00668a] text-white shadow-md" : "bg-surface-container-high text-on-surface-variant"
                  }`}
                >
                  <Icon name="home_pin" size={24} className={isDelivered ? "text-white" : "text-on-surface-variant"} />
                </div>
                <span className={`font-label-md text-label-md ${isDelivered ? "text-primary font-bold" : "text-on-surface-variant"}`}>
                  Delivered
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  {isDelivered ? "Completed" : "Est. Tomorrow"}
                </span>
              </div>
            </div>

            {/* Background connecting bar */}
            <div className="hidden md:block absolute top-[32px] left-[12%] right-[12%] h-2 bg-surface-container-high -z-0 rounded-full">
              <div
                className="h-full bg-primary rounded-full transition-all duration-700"
                style={{
                  width: isDelivered ? "100%" : isShipped ? "66%" : isConfirmed ? "33%" : "10%",
                }}
              ></div>
            </div>

            {/* Mobile View */}
            <div className="md:hidden flex items-center gap-3 bg-surface-container-low p-4 rounded-xl">
              <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center shrink-0">
                <Icon name="local_shipping" size={20} className="text-white" />
              </div>
              <div>
                <span className="font-label-md text-label-md text-primary font-bold uppercase block">
                  Current: {order?.status ? order.status.replace("_", " ") : "Placed"}
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  Express delivery on the way
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Package Items & Delivery Address Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 flex flex-col gap-6">
            <div className="rounded-2xl p-6 bg-surface-container-lowest shadow-[0_8px_0_#ffdf9f] border border-surface-container">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-surface-container">
                <h2 className="font-headline-md text-headline-md text-primary flex items-center gap-2 font-bold">
                  <Icon name="inventory_2" size={26} className="text-tertiary" />
                  <span>Package Items ({items.length})</span>
                </h2>
                <div className="inline-flex items-center gap-1.5 bg-surface-container-low px-3 py-1 rounded-full">
                  <Icon name="shield" size={16} className="text-primary" />
                  <span className="font-label-sm text-label-sm text-primary font-bold">
                    Safety info on every product
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                {items.map((item: any, idx: number) => {
                  const unitPrice = Number(
                    item.price_at_purchase ??
                    item.price ??
                    item.agreed_price ??
                    item.unit_price ??
                    item.product?.price ??
                    0
                  );
                  const quantity = Number(item.quantity || 1);
                  const itemTotal = (unitPrice * quantity).toFixed(2);
                  const originalMrp = item.product?.mrp ? Number(item.product.mrp) : null;

                  return (
                    <div
                      key={item.id || idx}
                      className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-xl overflow-hidden shrink-0 bg-surface-container-lowest shadow-sm flex items-center justify-center">
                          {item.product?.image_url ? (
                            <Image
                              src={item.product.image_url}
                              alt={item.product.name || "Product"}
                              width={80}
                              height={80}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Icon name="redeem" size={28} className="text-primary" />
                          )}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-label-md text-label-md text-on-surface font-bold">
                            {item.product?.name || `Product #${item.product_id}`}
                          </span>
                          <span className="font-body-sm text-body-sm text-on-surface-variant">
                            {item.product?.description?.slice(0, 60) || "Child-safe material and finishes"}...
                          </span>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="font-label-sm text-label-sm text-primary bg-surface-container-high px-2 py-0.5 rounded-full font-bold">
                              Qty: {quantity}
                            </span>
                            {item.is_bargained && (
                              <span className="font-label-sm text-label-sm text-tertiary bg-tertiary-fixed px-2 py-0.5 rounded-full font-bold">
                                Bargain Deal
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto">
                        <span className="font-headline-sm text-headline-sm text-primary font-bold">
                          ₹{unitPrice > 0 ? Number(itemTotal).toLocaleString("en-IN") : "0.00"}
                        </span>
                        {originalMrp && originalMrp > unitPrice && (
                          <span className="font-body-sm text-body-sm text-outline line-through">
                            ₹{Math.round(originalMrp * quantity).toLocaleString("en-IN")}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Delivery Address & Summary */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <div className="rounded-2xl p-6 bg-surface-container-lowest shadow-[0_8px_0_#ffdadc] border border-surface-container space-y-4">
              <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold flex items-center gap-2">
                <Icon name="home_pin" size={22} className="text-secondary" />
                <span>Shipping Address</span>
              </h3>
              <div className="bg-surface-container-low p-4 rounded-xl text-on-surface font-body-md text-body-md space-y-1">
                <p className="font-bold text-primary">Delivery Location</p>
                <p className="text-on-surface-variant">
                  {order?.delivery_address || "Home Address, Mumbai 400001, Maharashtra, India"}
                </p>
                <p className="text-xs text-outline pt-2">Standard Pan-India Express Delivery</p>
              </div>

              <div className="border-t border-surface-container pt-3 space-y-2 text-sm">
                <div className="flex justify-between text-on-surface-variant font-body-sm">
                  <span>Order Subtotal:</span>
                  <span className="font-bold text-on-surface">₹{totalAmount}</span>
                </div>
                <div className="flex justify-between text-on-surface-variant font-body-sm">
                  <span>Delivery Fee:</span>
                  <span className="font-bold text-secondary">Free</span>
                </div>
                <div className="flex justify-between text-base font-bold text-primary pt-2 border-t border-surface-container">
                  <span>Total Paid:</span>
                  <span>₹{totalAmount}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
