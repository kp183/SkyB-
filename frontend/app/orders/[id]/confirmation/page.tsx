"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Icon from "@/components/Icon";
import Skeleton from "@/components/ui/Skeleton";
import { api, getCurrentStoredUser } from "@/lib/api";

interface OrderConfirmationPageProps {
  params: Promise<{ id: string }>;
}

export default function OrderConfirmationPage({ params }: OrderConfirmationPageProps) {
  const { id } = use(params);
  const [order, setOrder] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [currentUser, setCurrentUser] = useState<any | null>(null);

  useEffect(() => {
    setCurrentUser(getCurrentStoredUser());
    async function loadOrder() {
      setLoading(true);
      try {
        const orderId = Number(id);
        if (!isNaN(orderId)) {
          const orderData = await api.getOrder(orderId);
          setOrder(orderData);
        }
      } catch (err) {
        console.error("Failed to load order confirmation details:", err);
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

  // Format date safely
  const formattedDate = order?.created_at
    ? new Date(order.created_at).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Today";

  const totalAmount = order?.total_amount ? Number(order.total_amount).toFixed(2) : "0.00";
  const items = order?.items || [];
  const userName = currentUser?.name || "Parent";

  // Check current order status
  const statusStr = (order?.status || "placed").toLowerCase();
  const isPlaced = statusStr === "placed" || statusStr === "pending_payment";
  const isConfirmed = statusStr === "confirmed";
  const isShipped = statusStr === "shipped";
  const isDelivered = statusStr === "delivered";

  // Step active helper
  const getStepStatus = (stepIndex: number) => {
    // 0: Placed, 1: Confirmed, 2: Shipped, 3: Delivered
    const currentStepIndex = isDelivered ? 3 : isShipped ? 2 : isConfirmed ? 1 : 0;
    if (stepIndex < currentStepIndex) return "completed";
    if (stepIndex === currentStepIndex) return "current";
    return "pending";
  };

  return (
    <div className="w-full pt-32 md:pt-36 bg-background min-h-screen pb-16">
      <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 flex flex-col gap-6">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-on-surface-variant font-label-md text-label-md pt-2">
          <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
            <Icon name="home" size={16} />
            <span>Home</span>
          </Link>
          <Icon name="chevron_right" size={16} />
          <Link href="/orders" className="hover:text-primary transition-colors">
            Orders
          </Link>
          <Icon name="chevron_right" size={16} />
          <span className="text-primary font-bold">Confirmation #{id}</span>
        </nav>

        {/* 1. Success Hero Banner (Stitch 1:1) */}
        <div className="relative overflow-hidden bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-[0_8px_0_#c4e7ff] flex flex-col md:flex-row items-center gap-6 border border-surface-container">
          <div className="relative flex-shrink-0 w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-surface-container-low flex items-center justify-center">
            {/* Playful celebratory accents */}
            <div className="absolute -top-1 -right-1 w-9 h-9 rounded-full bg-tertiary-fixed flex items-center justify-center shadow-sm">
              <Icon name="star" size={18} className="text-tertiary font-bold" />
            </div>
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-primary-fixed flex items-center justify-center text-primary shadow-inner">
              <Icon name="redeem" size={40} className="text-primary" />
            </div>
          </div>

          <div className="flex-1 text-center md:text-left flex flex-col gap-1.5">
            <div className="inline-flex items-center self-center md:self-start gap-1.5 bg-surface-container-low px-3 py-1 rounded-full">
              <span className="w-2.5 h-2.5 rounded-full bg-secondary-container"></span>
              <span className="font-label-sm text-label-sm text-primary uppercase tracking-wider font-extrabold">
                Confirmed &amp; Secured
              </span>
            </div>
            <h1 className="font-headline-lg text-headline-lg text-on-surface font-bold">
              Order Placed Successfully!
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Thank you, <span className="font-bold text-on-surface">{userName}</span>! Your order{" "}
              <span className="font-bold text-primary">#{id}</span> has been confirmed and is being prepared with joyful care.
            </p>
          </div>

          <div className="hidden lg:flex flex-col items-end justify-center bg-surface-container-low px-5 py-3 rounded-xl text-right shrink-0">
            <span className="font-label-sm text-label-sm text-on-surface-variant font-bold">Estimated Delivery</span>
            <span className="font-headline-sm text-headline-sm text-primary font-bold">Tomorrow</span>
            <span className="font-label-sm text-label-sm text-secondary font-bold">by 4:00 PM</span>
          </div>
        </div>

        {/* 2. Order Summary & Delivery Stepper Card (Stitch 1:1) */}
        <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-[0_8px_0_#ffdadc] flex flex-col gap-6 border border-surface-container">
          {/* Key Meta Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-xl bg-surface-container-low">
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-on-surface-variant font-bold">Order Number</span>
              <span className="font-label-lg text-label-lg text-on-surface font-bold">#{id}</span>
            </div>
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-on-surface-variant font-bold">Order Date</span>
              <span className="font-label-lg text-label-lg text-on-surface font-bold">{formattedDate}</span>
            </div>
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-on-surface-variant font-bold">Payment Status</span>
              <span className="font-label-lg text-label-lg text-secondary font-bold">
                {order?.status === "payment_failed" ? "Payment Failed" : "Paid (Mock Gateway)"}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-on-surface-variant font-bold">Total Amount</span>
              <span className="font-label-lg text-label-lg text-primary font-extrabold">₹{totalAmount}</span>
            </div>
          </div>

          {/* Delivery Timeline Stepper with connecting bar */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">Delivery Progress</h2>
              <span className="font-label-sm text-label-sm bg-primary-fixed text-primary px-3 py-1 rounded-full font-bold">
                Status: {order?.status ? order.status.replace("_", " ").toUpperCase() : "PLACED"}
              </span>
            </div>

            <div className="relative pt-2 pb-2">
              {/* Stepper horizontal connector bar */}
              <div className="hidden md:block absolute top-7 left-12 right-12 h-2 rounded-full bg-surface-container">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-700"
                  style={{
                    width: isDelivered ? "100%" : isShipped ? "75%" : isConfirmed ? "50%" : "25%",
                  }}
                ></div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 relative">
                {/* Step 1: Placed */}
                <div className="flex md:flex-col items-center md:items-center text-left md:text-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-[#00668a] text-white flex items-center justify-center shadow-md z-10 shrink-0">
                    <Icon name="check" size={22} className="text-white" />
                  </div>
                  <div>
                    <span className="font-label-md text-label-md text-primary font-bold block">Order Placed</span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant">{formattedDate}</span>
                  </div>
                </div>

                {/* Step 2: Confirmed & Packed */}
                <div className="flex md:flex-col items-center md:items-center text-left md:text-center gap-3">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center shadow-sm z-10 shrink-0 ${
                      getStepStatus(1) !== "pending" ? "bg-[#00668a] text-white" : "bg-surface-container text-outline"
                    }`}
                  >
                    <Icon name="inventory_2" size={22} className={getStepStatus(1) !== "pending" ? "text-white" : "text-outline"} />
                  </div>
                  <div>
                    <span className={`font-label-md text-label-md font-bold block ${getStepStatus(1) !== "pending" ? "text-primary" : "text-on-surface"}`}>
                      Packed &amp; Dispatched
                    </span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant">
                      {isConfirmed || isShipped || isDelivered ? "Completed" : "In Progress"}
                    </span>
                  </div>
                </div>

                {/* Step 3: Out for Delivery */}
                <div className="flex md:flex-col items-center md:items-center text-left md:text-center gap-3">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center shadow-sm z-10 shrink-0 ${
                      getStepStatus(2) !== "pending" ? "bg-[#00668a] text-white" : "bg-surface-container text-outline"
                    }`}
                  >
                    <Icon name="local_shipping" size={22} className={getStepStatus(2) !== "pending" ? "text-white" : "text-outline"} />
                  </div>
                  <div>
                    <span className={`font-label-md text-label-md font-bold block ${getStepStatus(2) !== "pending" ? "text-primary" : "text-on-surface"}`}>
                      Out for Delivery
                    </span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant">
                      {isShipped || isDelivered ? "On the way" : "Pending Handover"}
                    </span>
                  </div>
                </div>

                {/* Step 4: Delivered */}
                <div className="flex md:flex-col items-center md:items-center text-left md:text-center gap-3">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center shadow-sm z-10 shrink-0 ${
                      isDelivered ? "bg-[#00668a] text-white" : "bg-surface-container text-outline"
                    }`}
                  >
                    <Icon name="home_pin" size={22} className={isDelivered ? "text-white" : "text-outline"} />
                  </div>
                  <div>
                    <span className={`font-label-md text-label-md font-bold block ${isDelivered ? "text-primary" : "text-on-surface"}`}>
                      Delivered
                    </span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant">
                      {isDelivered ? "Delivered to Home" : "Standard Delivery"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Items in this Package (Fixed NaN bug by reading all price variants) */}
          <div className="flex flex-col gap-3 pt-4 border-t border-surface-container">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
              Items in this Package ({items.length})
            </h2>

            <div className="flex flex-col gap-3">
              {items.map((item: any, idx: number) => {
                // Safeguard against NaN: inspect price_at_purchase, price, agreed_price, unit_price, or product.price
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
                    className="bg-surface-container-low rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 w-full sm:w-auto">
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg bg-surface-container flex items-center justify-center overflow-hidden flex-shrink-0 shadow-sm">
                        {item.product?.image_url ? (
                          <Image
                            src={item.product.image_url}
                            alt={item.product.name || "Product"}
                            width={80}
                            height={80}
                            unoptimized
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Icon name="redeem" size={28} className="text-primary" />
                        )}
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-label-lg text-label-lg text-on-surface font-bold">
                            {item.product?.name || `Product #${item.product_id}`}
                          </span>
                          {item.is_bargained && (
                            <span className="bg-tertiary-fixed text-on-tertiary-fixed font-label-sm text-label-sm px-2 py-0.5 rounded-full inline-flex items-center gap-1 font-bold">
                              <Icon name="smart_toy" size={12} />
                              <span>Bargain Deal</span>
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 font-body-sm text-body-sm text-on-surface-variant flex-wrap">
                          <span>Qty: {quantity}</span>
                          {item.product?.age_group && (
                            <>
                              <span>•</span>
                              <span>Age: {item.product.age_group}</span>
                            </>
                          )}
                          <span>•</span>
                          <span>Safety info on label</span>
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

          {/* 4. Action Buttons Row (Stitch 1:1 Locked Tokens: Continue Shopping #fe7488 & Track Order #00668a) */}
          <div className="flex flex-col sm:flex-row items-center justify-end gap-4 pt-4 border-t border-surface-container">
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-3 rounded-full font-label-lg text-label-lg text-white bg-[#fe7488] shadow-[0_5px_0_#730425] active:translate-y-[2px] active:shadow-[0_3px_0_#730425] hover:brightness-105 transition-all text-center font-bold"
            >
              <Icon name="shopping_bag" size={20} className="mr-2 text-white" />
              <span>Continue Shopping</span>
            </Link>
            <Link
              href={`/orders/${id}`}
              className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-3 rounded-full font-label-lg text-label-lg text-white bg-[#00668a] shadow-[0_4px_0_#004965] active:translate-y-[2px] active:shadow-[0_2px_0_#004965] hover:brightness-105 transition-all text-center font-bold"
            >
              <Icon name="local_shipping" size={20} className="mr-2 text-white" />
              <span>Track Order</span>
            </Link>
          </div>
        </div>

        {/* 5. Helpful Assistance Banner (Stitch 1:1 Light-Blue SkyBot Banner) */}
        <div className="bg-[#dce9ff] rounded-2xl p-6 sm:p-7 flex flex-col md:flex-row items-center justify-between gap-4 border border-surface-container">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-[#00668a] flex items-center justify-center text-white shrink-0 shadow-sm">
              <Icon name="support_agent" size={26} className="text-white" />
            </div>
            <div className="flex flex-col">
              <span className="font-label-lg text-label-lg text-on-surface font-bold">
                Need help with your order?
              </span>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Our parent support team and SkyBot assistant are available 24/7 for shipping and return questions.
              </p>
            </div>
          </div>
          <div className="w-full md:w-auto shrink-0">
            <Link
              href="/skybot"
              className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full font-label-md text-label-md text-white bg-[#e1a800] shadow-[0_5px_0_#795900] active:translate-y-[2px] active:shadow-[0_3px_0_#795900] hover:brightness-105 transition-all font-bold"
            >
              <Icon name="smart_toy" size={18} className="text-white" />
              <span>Chat with SkyBot</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
