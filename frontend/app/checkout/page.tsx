"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import {
  clearStoredLiveAddress,
  detectLiveAddress,
  getStoredLiveAddress,
  LiveAddress,
} from "@/lib/location";
import Icon from "@/components/Icon";

export default function CheckoutPage() {
  const [cart, setCart] = useState<any>(null);
  const [address, setAddress] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [city, setCity] = useState("");
  const [geoState, setGeoState] = useState("");
  const [pincode, setPincode] = useState("");
  const [autoFilledFromLocation, setAutoFilledFromLocation] = useState(false);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [locationMsg, setLocationMsg] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);

  // Order & Payment state
  const [createdOrder, setCreatedOrder] = useState<any>(null);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [paymentResult, setPaymentResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const applyLiveAddress = (live: LiveAddress) => {
    setStreetAddress(live.streetAddress || "");
    setCity(live.city || "");
    setGeoState(live.state || "");
    setPincode(live.pincode || "");
    const combined = [live.streetAddress, live.city, live.state, live.pincode]
      .filter(Boolean)
      .join(", ");
    setAddress(combined || live.formattedAddress || "");
    setAutoFilledFromLocation(true);
    setAddressError(null);
  };

  const syncStructuredAddress = (
    nextStreet: string,
    nextCity: string,
    nextState: string,
    nextPin: string
  ) => {
    const combined = [nextStreet.trim(), nextCity.trim(), nextState.trim(), nextPin.trim()]
      .filter(Boolean)
      .join(", ");
    setAddress(combined);
    if (addressError) setAddressError(null);
  };

  useEffect(() => {
    const stored = getStoredLiveAddress();
    if (stored && (stored.streetAddress || stored.city || stored.pincode)) {
      applyLiveAddress(stored);
    }

    async function loadCart() {
      try {
        const data = await api.getCart();
        setCart(data);

        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search);
          const oid = params.get("order_id");
          if (oid) {
            const existing = await api.getOrder(Number(oid));
            if (existing) {
              setCreatedOrder(existing);
            }
          }
        }
      } catch (err: any) {
        if (err.status === 401) window.location.href = "/login";
      } finally {
        setLoading(false);
      }
    }
    loadCart();
  }, []);

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("[CHECKOUT] handleCreateOrder called, address len:", address.trim().length);
    if (!address.trim() || address.trim().length < 10) {
      setAddressError(
        "Please enter a complete delivery address (building, street, city, pincode, minimum 10 characters)."
      );
      return;
    }
    setAddressError(null);
    setIsProcessing(true);
    setError(null);

    try {
      const order = await api.checkout(address.trim());
      console.log("[CHECKOUT] Order successfully created with ID:", order?.id);
      setCreatedOrder(order);
    } catch (err: any) {
      console.error("[CHECKOUT] Checkout API error:", err);
      setError(err.message || "Failed to process checkout");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExecuteMockPay = async () => {
    if (!createdOrder) return;
    setIsProcessing(true);
    try {
      const result = await api.mockPay(createdOrder.id, simulateFailure);
      setPaymentResult(result);
    } catch (err: any) {
      setError(err.message || "Mock payment error");
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-on-surface-variant animate-pulse">
        Preparing your playground checkout...
      </div>
    );
  }

  // Final confirmation screen on payment result
  if (paymentResult) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 text-center space-y-4">
        {paymentResult.payment_successful ? (
          <div className="rounded-2xl bg-surface-container-lowest p-6 sm:p-8 shadow-[0_8px_0_#7bd0ff] space-y-4 border-2 border-primary-container">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-fixed text-primary shadow-[0_2px_0_#7bd0ff]">
              <Icon name="check_circle" size={36} />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-on-surface">
              Order Placed Successfully!
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              Order #{createdOrder.id} is locked with status:{" "}
              <strong className="text-primary font-bold">{paymentResult.status}</strong>.
            </p>
            <div className="rounded-xl bg-surface-container-low p-4 text-left text-xs sm:text-sm space-y-1.5 text-on-surface border border-surface-container-high">
              <p>
                <span className="font-bold">Total Paid:</span> ₹
                {createdOrder.total_amount.toFixed(2)}
              </p>
              {createdOrder.discount_applied > 0 && (
                <p className="text-primary font-bold">
                  Coupon Applied: ₹{createdOrder.discount_applied.toFixed(2)} savings (
                  {createdOrder.applied_coupon_code})
                </p>
              )}
              <p>
                <span className="font-bold">Delivery Address:</span>{" "}
                {createdOrder.delivery_address}
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <Link
                href={`/orders/${createdOrder.id}/confirmation`}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-secondary-container text-on-secondary py-3 px-4 font-bold text-sm sm:text-base shadow-[0_4px_0_#730425] hover:brightness-105 transition-all whitespace-nowrap"
              >
                <span>View Order Confirmation</span>
                <Icon name="check_circle" size={18} className="shrink-0" />
              </Link>
              <Link
                href="/orders"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-surface-container text-on-surface py-2.5 px-4 font-bold text-sm shadow-[0_2px_0_#bdc8d1] hover:bg-surface-container-high transition-all"
              >
                <span>Order History</span>
                <Icon name="history" size={16} className="shrink-0" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-surface-container-lowest p-6 sm:p-8 shadow-[0_8px_0_#fe7488] space-y-4 border-2 border-secondary-container">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-secondary-fixed text-secondary shadow-[0_2px_0_#fe7488]">
              <Icon name="cancel" size={36} />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-on-surface">
              Payment Simulation Failed
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              {paymentResult.message}
            </p>
            <p className="text-[11px] text-on-surface-variant">
              Status recorded as &apos;payment_failed&apos;. Your cart items remain intact for another attempt.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                id="mock-pay-retry-btn"
                onClick={() => setPaymentResult(null)}
                className="flex-1 rounded-full bg-primary text-on-primary py-2.5 px-4 font-bold text-sm shadow-[0_3px_0_#004965] hover:bg-on-primary-container cursor-pointer transition-all"
              >
                Retry Simulation
              </button>
              <Link
                href="/cart"
                className="flex-1 rounded-full bg-surface-container text-on-surface py-2.5 px-4 font-bold text-sm shadow-[0_2px_0_#bdc8d1] hover:bg-surface-container-high text-center transition-all"
              >
                Return to Cart
              </Link>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <Link
        href="/cart"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-low text-on-surface hover:bg-surface-container text-xs sm:text-sm font-bold shadow-[0_2px_0_#bdc8d1] transition-all"
      >
        <Icon name="arrow_back" size={16} />
        <span>Back to Cart</span>
      </Link>

      <h1 className="text-xl sm:text-2xl font-bold text-on-surface flex items-center gap-2">
        <Icon name="shopping_cart_checkout" className="text-primary shrink-0" size={28} />
        <span>Checkout &amp; Payment Sandbox</span>
      </h1>

      {error && (
        <div className="rounded-xl bg-error-container p-3.5 text-on-error-container text-xs sm:text-sm shadow-[0_2px_0_#ffdad6] flex items-center gap-2">
          <Icon name="error" size={18} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-start">
        {/* Delivery Form */}
        <div className="lg:col-span-2 space-y-6">
          {!createdOrder ? (
            <form
              onSubmit={handleCreateOrder}
              noValidate
              className="rounded-2xl bg-surface-container-lowest p-4 sm:p-6 shadow-[0_8px_0_#bdc8d1] space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center text-on-primary shrink-0">
                    <Icon name="location_on" size={18} />
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-on-surface">
                    1. Delivery Address
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      setLocationMsg(null);
                      setIsDetectingLocation(true);
                      try {
                        const detected = await detectLiveAddress();
                        applyLiveAddress(detected);
                      } catch (err: any) {
                        setLocationMsg(err?.message || "Unable to detect location.");
                      } finally {
                        setIsDetectingLocation(false);
                      }
                    }}
                    disabled={isDetectingLocation}
                    className="px-3 py-1.5 rounded-full bg-[#e6eeff] hover:bg-[#dce7ff] text-[#00668a] text-xs font-bold shadow-[0_2px_0_#bdc8d1] cursor-pointer disabled:opacity-60"
                  >
                    {isDetectingLocation ? "Detecting..." : "📍 Fetch Live Location"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearStoredLiveAddress();
                      setStreetAddress("");
                      setCity("");
                      setGeoState("");
                      setPincode("");
                      setAddress("");
                      setAutoFilledFromLocation(false);
                      setLocationMsg(null);
                    }}
                    className="px-3 py-1.5 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-bold cursor-pointer"
                  >
                    Clear &amp; Enter Manually
                  </button>
                </div>
              </div>

              {autoFilledFromLocation && (
                <div className="rounded-xl bg-[#eaf6fd] border border-[#c4e7ff] px-3.5 py-2.5 text-xs font-semibold text-[#004965]">
                  Auto-filled from your current location — please verify your address or clear to enter manually.
                </div>
              )}

              {locationMsg && (
                <div className="rounded-xl bg-error-container px-3.5 py-2 text-xs font-bold text-on-error-container">
                  {locationMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">
                    Street / Locality / Flat
                  </label>
                  <input
                    type="text"
                    value={streetAddress}
                    onChange={(e) => {
                      const val = e.target.value;
                      setStreetAddress(val);
                      syncStructuredAddress(val, city, geoState, pincode);
                    }}
                    placeholder="House / Flat, Street, Locality"
                    className="w-full rounded-xl border border-surface-container-high px-3 py-2 text-xs sm:text-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCity(val);
                      syncStructuredAddress(streetAddress, val, geoState, pincode);
                    }}
                    placeholder="City"
                    className="w-full rounded-xl border border-surface-container-high px-3 py-2 text-xs sm:text-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-on-surface-variant mb-1">
                      State
                    </label>
                    <input
                      type="text"
                      value={geoState}
                      onChange={(e) => {
                        const val = e.target.value;
                        setGeoState(val);
                        syncStructuredAddress(streetAddress, city, val, pincode);
                      }}
                      placeholder="State"
                      className="w-full rounded-xl border border-surface-container-high px-3 py-2 text-xs sm:text-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-on-surface-variant mb-1">
                      Pincode
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "");
                        setPincode(val);
                        syncStructuredAddress(streetAddress, city, geoState, val);
                      }}
                      placeholder="6-digit PIN"
                      className="w-full rounded-xl border border-surface-container-high px-3 py-2 text-xs sm:text-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1">
                  Full Delivery Address
                </label>
                <textarea
                  id="checkout-address-input"
                  rows={2}
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    if (addressError) setAddressError(null);
                  }}
                  placeholder="Enter full shipping address (flat/house, street, locality, city, pincode)..."
                  className={`w-full rounded-xl border p-3 text-xs sm:text-sm text-on-surface focus:outline-none ${
                    addressError
                      ? "border-secondary bg-secondary-fixed/20"
                      : "border-surface-container-high focus:border-primary shadow-[0_2px_0_#bdc8d1]"
                  }`}
                />
                {addressError && (
                  <p className="mt-1 text-[11px] text-secondary font-bold">
                    {addressError}
                  </p>
                )}
              </div>

              <button
                id="checkout-submit-btn"
                type="submit"
                disabled={isProcessing}
                className="w-full rounded-full bg-primary text-on-primary py-3 px-4 font-bold text-sm sm:text-base shadow-[0_4px_0_#004965] hover:bg-on-primary-container active:translate-y-[2px] active:shadow-[0_1px_0_#004965] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <span>{isProcessing ? "Processing..." : "Proceed to Payment Simulation"}</span>
                <Icon name="arrow_forward" size={18} className="shrink-0" />
              </button>
            </form>
          ) : (
            /* Mock Payment Gateway Component */
            <div className="rounded-2xl bg-surface-container-lowest p-4 sm:p-6 shadow-[0_8px_0_#c4e7ff] space-y-5 border-2 border-primary-container">
              <div className="flex items-center justify-between border-b border-surface-container-high pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center text-on-primary shrink-0">
                    <Icon name="credit_card" size={18} />
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-on-surface">
                    2. Mock Payment Simulator
                  </h2>
                </div>
                <span className="text-[11px] font-bold rounded-full bg-primary-fixed text-on-primary-fixed px-3 py-1 shadow-[0_1px_0_#7bd0ff]">
                  Academic Sandbox
                </span>
              </div>

              <p className="text-xs sm:text-sm text-on-surface-variant">
                Order #{createdOrder.id} is initialized with status:{" "}
                <strong className="text-secondary font-bold">{createdOrder.status}</strong>.
              </p>

              {/* Simulation Toggle */}
              <div className="rounded-xl border border-surface-container-high bg-surface-container-low p-4 space-y-2">
                <label className="flex items-center gap-2.5 font-bold text-sm text-on-surface cursor-pointer">
                  <input
                    id="simulate-failure-checkbox"
                    type="checkbox"
                    checked={simulateFailure}
                    onChange={(e) => setSimulateFailure(e.target.checked)}
                    className="h-5 w-5 rounded-md text-secondary focus:ring-secondary accent-secondary cursor-pointer"
                  />
                  <span>Simulate Payment Failure (Evaluation Demo Control)</span>
                </label>
                <p className="text-xs text-on-surface-variant pl-7 leading-relaxed">
                  Check this box to test the payment rejection branch: the order transitions to{" "}
                  <code className="bg-surface-container-lowest px-1.5 py-0.5 rounded-full border border-surface-container-high font-bold text-[11px]">
                    payment_failed
                  </code>{" "}
                  and your cart remains untouched.
                </p>
              </div>

              <button
                id="mock-pay-btn"
                onClick={handleExecuteMockPay}
                disabled={isProcessing}
                className={`w-full rounded-full py-3 px-4 font-bold text-sm sm:text-base text-white transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  simulateFailure
                    ? "bg-secondary shadow-[0_4px_0_#730425] hover:brightness-105"
                    : "bg-secondary-container text-on-secondary shadow-[0_4px_0_#730425] hover:brightness-105"
                }`}
              >
                <Icon
                  name={simulateFailure ? "error" : "check_circle"}
                  size={18}
                  className="shrink-0"
                />
                <span>
                  {isProcessing
                    ? "Simulating Transaction..."
                    : simulateFailure
                    ? "Simulate Payment Failure"
                    : `Confirm Mock Payment (₹${createdOrder.total_amount.toFixed(2)})`}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Order Summary Sidebar */}
        <div className="rounded-2xl bg-surface-container-lowest p-5 sm:p-6 shadow-[0_8px_0_#ffdadc] h-fit space-y-4">
          <h3 className="text-base sm:text-lg font-bold text-on-surface">
            Payment Breakdown
          </h3>

          {createdOrder ? (
            <div className="space-y-2.5 text-xs sm:text-sm">
              <div className="flex justify-between text-on-surface-variant">
                <span>Items Subtotal:</span>
                <span className="font-bold text-on-surface">
                  ₹{(createdOrder.total_amount + createdOrder.discount_applied).toFixed(2)}
                </span>
              </div>
              {createdOrder.discount_applied > 0 && (
                <div className="flex justify-between text-primary font-bold">
                  <span className="flex items-center gap-1">
                    <Icon name="sell" size={14} className="shrink-0" />
                    Coupon Discount:
                  </span>
                  <span>-₹{createdOrder.discount_applied.toFixed(2)}</span>
                </div>
              )}
              <div className="border-t border-surface-container-high pt-2 flex items-baseline justify-between font-bold text-on-surface">
                <span className="text-sm sm:text-base">Final Payable:</span>
                <span className="text-lg sm:text-xl text-primary font-extrabold">₹{createdOrder.total_amount.toFixed(2)}</span>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 text-xs sm:text-sm">
              <div className="flex justify-between text-on-surface-variant">
                <span>Cart Subtotal:</span>
                <span className="font-bold text-on-surface">
                  ₹{cart?.total_amount?.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-on-surface-variant">
                <span>Coupon Savings:</span>
                <span className="italic">Calculated on confirmation</span>
              </div>
              <div className="border-t border-surface-container-high pt-2 flex items-baseline justify-between font-bold text-on-surface">
                <span className="text-sm sm:text-base">Estimated Total:</span>
                <span className="text-lg sm:text-xl text-primary font-extrabold">₹{cart?.total_amount?.toFixed(2)}</span>
              </div>
            </div>
          )}

          <div className="rounded-xl bg-surface-container-low border border-surface-container-high p-3 sm:p-4 text-[12px] text-on-surface-variant space-y-1">
            <p className="font-bold flex items-center gap-1.5 text-on-surface">
              <Icon name="school" size={16} className="text-primary shrink-0" />
              Academic Evaluation Sandbox
            </p>
            <p className="text-[11px] leading-relaxed">
              No real credit card or bank credentials are required. Payments are handled via a simulated sandbox.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
