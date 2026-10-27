"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Icon from "@/components/Icon";
import Skeleton from "@/components/ui/Skeleton";
import { api } from "@/lib/api";

interface OrderConfirmationPageProps {
  params: Promise<{ id: string }>;
}

export default function OrderConfirmationPage({ params }: OrderConfirmationPageProps) {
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
        console.error("Failed to load order confirmation details:", err);
      } finally {
        setLoading(false);
      }
    }
    loadOrder();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-12 pt-32 space-y-6">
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

  return (
    <div className="w-full pt-32 bg-background min-h-screen pb-16">
      <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 flex flex-col gap-6">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-on-surface-variant font-label-md text-label-md">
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

        {/* Success Hero Banner */}
        <div className="relative overflow-hidden bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-[0_8px_0_#c4e7ff] flex flex-col md:flex-row items-center gap-6 border border-surface-container">
          <div className="relative flex-shrink-0 w-24 h-24 rounded-full bg-surface-container-low flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-primary-fixed flex items-center justify-center text-primary shadow-inner">
              <Icon name="check_circle" size={40} className="text-primary" />
            </div>
            <div className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-tertiary-fixed flex items-center justify-center shadow-sm">
              <Icon name="star" size={18} className="text-tertiary font-bold" />
            </div>
          </div>

          <div className="flex-1 text-center md:text-left flex flex-col gap-1">
            <div className="inline-flex items-center self-center md:self-start gap-1.5 bg-surface-container-low px-3 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-secondary-container"></span>
              <span className="font-label-sm text-label-sm text-primary uppercase tracking-wider font-extrabold">
                Confirmed &amp; Secured
              </span>
            </div>
            <h1 className="font-headline-lg text-headline-lg text-on-surface font-bold">
              Order Placed Successfully!
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Your order <span className="font-bold text-primary">#{id}</span> has been confirmed and is being prepared with joyful care.
            </p>
          </div>

          <div className="hidden lg:flex flex-col items-end justify-center bg-surface-container-low px-5 py-3 rounded-xl text-right">
            <span className="font-label-sm text-label-sm text-on-surface-variant font-bold">Estimated Delivery</span>
            <span className="font-headline-sm text-headline-sm text-primary font-bold">3-5 Business Days</span>
            <span className="font-label-sm text-label-sm text-secondary font-bold">Standard Shipping</span>
          </div>
        </div>

        {/* Order Summary & Delivery Stepper Card */}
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
                {order?.payment_status === "paid" || order?.status !== "payment_failed"
                  ? "Paid (Mock Gateway)"
                  : "Payment Pending"}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-on-surface-variant font-bold">Total Amount</span>
              <span className="font-label-lg text-label-lg text-primary font-extrabold">₹{totalAmount}</span>
            </div>
          </div>

          {/* Delivery Timeline Stepper */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">Delivery Progress</h2>
              <span className="font-label-sm text-label-sm bg-primary-fixed text-primary px-3 py-1 rounded-full font-bold">
                Status: {order?.status ? order.status.replace("_", " ").toUpperCase() : "PLACED"}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2">
              <div className="flex md:flex-col items-center text-left md:text-center gap-3">
                <div className="w-10 h-10 rounded-full btn-primary-action text-white flex items-center justify-center font-bold shadow-md">
                  <Icon name="check" size={20} className="text-white" />
                </div>
                <div>
                  <span className="font-label-md text-label-md text-primary font-bold block">Order Placed</span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">{formattedDate}</span>
                </div>
              </div>

              <div className="flex md:flex-col items-center text-left md:text-center gap-3">
                <div className="w-10 h-10 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center">
                  <Icon name="inventory_2" size={20} />
                </div>
                <div>
                  <span className="font-label-md text-label-md text-on-surface font-bold block">Confirmed &amp; Packed</span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">In Progress</span>
                </div>
              </div>

              <div className="flex md:flex-col items-center text-left md:text-center gap-3">
                <div className="w-10 h-10 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center">
                  <Icon name="local_shipping" size={20} />
                </div>
                <div>
                  <span className="font-label-md text-label-md text-on-surface font-bold block">Shipped</span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">Pending Handover</span>
                </div>
              </div>

              <div className="flex md:flex-col items-center text-left md:text-center gap-3">
                <div className="w-10 h-10 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center">
                  <Icon name="home_pin" size={20} />
                </div>
                <div>
                  <span className="font-label-md text-label-md text-on-surface font-bold block">Delivered</span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">Standard Delivery</span>
                </div>
              </div>
            </div>
          </div>

          {/* Items in Package */}
          <div className="flex flex-col gap-3 pt-4 border-t border-surface-container">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
              Items in this Package ({items.length})
            </h2>

            <div className="flex flex-col gap-3">
              {items.map((item: any, idx: number) => (
                <div
                  key={idx}
                  className="bg-surface-container-low rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 w-full sm:w-auto">
                    <div className="w-16 h-16 rounded-lg bg-white flex items-center justify-center overflow-hidden flex-shrink-0 shadow-sm">
                      {item.product?.image_url ? (
                        <Image
                          src={item.product.image_url}
                          alt={item.product.name || "Product"}
                          width={64}
                          height={64}
                          className="object-contain"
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
                      <div className="flex items-center gap-2 font-body-sm text-body-sm text-on-surface-variant">
                        <span>Qty: {item.quantity}</span>
                        <span>•</span>
                        <span>Safety info on label</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right sm:text-right w-full sm:w-auto">
                    <span className="font-headline-sm text-headline-sm text-primary font-bold">
                      ₹{Number(item.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row items-center gap-3 pt-4 border-t border-surface-container">
            <Link
              href="/"
              className="w-full sm:w-auto px-6 py-3 rounded-full btn-primary-action text-white font-label-md text-label-md shadow-[0_4px_0_#004965] active:translate-y-0.5 text-center transition-all font-bold"
            >
              Back to Home
            </Link>
            <Link
              href="/orders"
              className="w-full sm:w-auto px-6 py-3 rounded-full bg-surface-container text-on-surface font-label-md text-label-md hover:bg-surface-container-high transition-all text-center font-bold shadow-[0_2px_0_#bfc8ce]"
            >
              View All Orders
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
