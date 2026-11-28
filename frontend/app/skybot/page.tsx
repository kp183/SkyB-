"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Icon from "@/components/Icon";
import { api, getCurrentStoredUser } from "@/lib/api";
import { useSkyBot } from "@/context/SkyBotContext";

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  timestamp: string;
  dealPrice?: number;
  savings?: number;
  round?: number;
}

export default function SkyBotHubPage() {
  const { openSkyBot } = useSkyBot();
  const [product, setProduct] = useState<any | null>(null);
  const [session, setSession] = useState<any | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [offerInput, setOfferInput] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [appliedToCart, setAppliedToCart] = useState<boolean>(false);
  const [faqOpen, setFaqOpen] = useState<{ [key: number]: boolean }>({ 0: true });

  // Load a sample product for the Interactive Sandbox (Product ID 2 or fallback 1)
  useEffect(() => {
    async function loadSampleProduct() {
      try {
        const prod = await api.getProduct(2).catch(() => api.getProduct(1));
        setProduct(prod);

        // Initial welcome message
        setMessages([
          {
            id: "welcome-1",
            sender: "bot",
            text: `Namaste! I'm SkyBot. ${prod.name} is currently listed at ₹${prod.price.toFixed(0)}. What price would make you jump for joy today?`,
            timestamp: "Just now",
          },
        ]);
      } catch (err) {
        console.error("Failed to load sample product for SkyBot Hub:", err);
      }
    }
    loadSampleProduct();
  }, []);

  // Handle submitting an offer in the interactive simulator
  const handleSubmitOffer = async (amount: number) => {
    if (!product || amount <= 0 || loading) return;
    setLoading(true);

    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    // Add user message
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: `How about ₹${amount}?`,
      timestamp: now,
    };

    setMessages((prev) => [...prev, userMsg]);
    setOfferInput("");

    try {
      // 1. Ensure a session exists
      let currentSession = session;
      if (!currentSession) {
        try {
          currentSession = await api.startBargain(product.id);
          setSession(currentSession);
        } catch (sErr: any) {
          // If guest, simulate sandbox response or prompt login
          if (sErr.status === 401) {
            // Friendly simulation mode for guest parents on Hub
            const minAllowed = product.min_price || Math.round(product.price * 0.85);
            const counter = Math.max(minAllowed, Math.round(amount * 1.05));
            const accepted = amount >= minAllowed;

            setTimeout(() => {
              const botReply: ChatMessage = {
                id: `bot-${Date.now()}`,
                sender: "bot",
                text: accepted
                  ? `Deal! ₹${amount} sounds wonderful. Log in to apply this directly to your live cart!`
                  : `I cannot go quite that low, but I can offer ₹${counter}. Deal?`,
                timestamp: now,
                dealPrice: accepted ? amount : counter,
                savings: Math.max(0, Math.round(product.price - (accepted ? amount : counter))),
                round: 1,
              };
              setMessages((prev) => [...prev, botReply]);
              setLoading(false);
            }, 600);
            return;
          }
          throw sErr;
        }
      }

      // 2. Send offer to real endpoint
      const result = await api.submitBargainOffer(currentSession.session_id, amount);
      const isAccepted = result.status === "accepted";
      const counterPrice = result.counter_price || amount;

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: "bot",
        text: isAccepted
          ? `Deal reached! ₹${counterPrice} is accepted. You can apply it directly to your cart now!`
          : result.message || `I can meet you at ₹${counterPrice}. Does that work?`,
        timestamp: now,
        dealPrice: counterPrice,
        savings: Math.max(0, Math.round(product.price - counterPrice)),
        round: result.round_number || 1,
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      console.error("Simulation error:", err);
      const fallbackMsg: ChatMessage = {
        id: `bot-err-${Date.now()}`,
        sender: "bot",
        text: "I couldn't process that offer right now. Please try again or log in to start an authenticated session.",
        timestamp: now,
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyToCart = async (price: number) => {
    if (!product) return;
    const user = getCurrentStoredUser();
    if (!user) {
      window.location.href = "/login?next=" + encodeURIComponent("/skybot");
      return;
    }
    try {
      if (session) {
        await api.acceptBargain(session.session_id);
      } else {
        await api.addToCart(product.id, 1);
      }
      setAppliedToCart(true);
      window.dispatchEvent(new Event("cart-updated"));
      setTimeout(() => setAppliedToCart(false), 3000);
    } catch (err: any) {
      console.error("Failed to apply bargain deal to cart", err);
    }
  };

  const resetSandbox = () => {
    setSession(null);
    if (product) {
      setMessages([
        {
          id: "welcome-reset",
          sender: "bot",
          text: `Namaste! I'm SkyBot. ${product.name} is currently listed at ₹${product.price.toFixed(0)}. What price would make you jump for joy today?`,
          timestamp: "Just now",
        },
      ]);
    }
  };

  // Suggestion chips at 90%, 85%, 80%
  const suggestions = product
    ? [
        Math.round(product.price * 0.9),
        Math.round(product.price * 0.85),
        Math.round(product.price * 0.8),
      ]
    : [584, 552, 519];

  return (
    <div className="w-full pt-28 bg-surface min-h-screen">
      {/* Hero Section */}
      <section className="relative w-full overflow-hidden px-4 md:px-10 py-12 bg-gradient-to-b from-primary-fixed/20 to-transparent">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Hero Copy */}
          <div className="lg:col-span-7 flex flex-col items-start gap-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-high text-primary shadow-sm">
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-secondary animate-ping"></span>
              <span className="font-label-sm text-label-sm uppercase tracking-wider font-extrabold">
                Fair Indian Rupee Negotiator
              </span>
            </div>

            <h1 className="font-headline-lg text-headline-lg sm:text-display-lg text-on-surface font-bold tracking-tight leading-tight">
              Bargain with <span className="text-primary underline decoration-secondary decoration-4">SkyBot</span>:
              <br />
              Fair Deals for Playful Milestones
            </h1>

            <p className="font-body-lg text-body-lg text-on-surface-variant max-w-xl">
              Experience instant, algorithm-governed price discovery. Negotiate discounts in real-time
              directly with our friendly AI shopping assistant—strictly grounded by guaranteed quality standards.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/deals"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full btn-primary-action text-on-primary font-label-lg text-label-lg shadow-[0_5px_0_#004965] active:translate-y-0.5 transition-all"
              >
                <Icon name="shopping_bag" size={20} />
                <span>Explore Top Deals</span>
              </Link>
              <a
                href="#simulator"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-surface-container text-on-surface font-label-md text-label-md shadow-[0_3px_0_#bfc8ce] hover:bg-surface-container-high transition-all"
              >
                <Icon name="play_circle" size={18} />
                <span>Try Live Sandbox</span>
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-4 text-on-surface-variant font-label-sm text-label-sm">
              <div className="flex items-center gap-1.5">
                <Icon name="check_circle" size={18} className="text-primary" />
                <span>Guaranteed Floor Pricing</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Icon name="bolt" size={18} className="text-secondary" />
                <span>Instant Cart Application</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Icon name="savings" size={18} className="text-tertiary" />
                <span>Save Up to 20% Legally</span>
              </div>
            </div>
          </div>

          {/* Bot Mascot Presentation Card */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-full max-w-sm bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_0_#c4e7ff] border border-surface-container flex flex-col items-center text-center relative overflow-hidden">
              <div className="w-40 h-40 rounded-full bg-primary-fixed flex items-center justify-center p-4 relative my-2">
                <div className="w-24 h-24 rounded-full bg-[#00668a] flex items-center justify-center text-white shadow-inner">
                  <Icon name="smart_toy" size={56} className="text-white" />
                </div>
                <div className="absolute -bottom-1 -left-2 bg-tertiary-fixed text-on-tertiary-fixed font-headline-sm text-headline-sm px-3 py-1 rounded-full shadow-md flex items-center gap-1 font-bold">
                  <span>₹ SAVE</span>
                </div>
              </div>

              <div className="mt-4 w-full bg-surface-container-low rounded-xl p-3 flex flex-col gap-1 text-left">
                <div className="flex items-center justify-between">
                  <span className="font-label-md text-label-md text-primary font-bold">SkyBot AI Engine</span>
                  <span className="font-label-sm text-label-sm text-outline">Active</span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  “Hi Super-Parent! Ready to score fair prices? Try your best offer in the interactive simulator below!”
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How SkyBot Works Section */}
      <section className="w-full px-4 md:px-10 py-12 bg-surface-container-low/60">
        <div className="max-w-6xl mx-auto flex flex-col gap-8">
          <div className="flex flex-col items-center text-center gap-2 max-w-2xl mx-auto">
            <span className="font-label-md text-label-md uppercase tracking-wider text-secondary font-bold">
              Three Quick Steps
            </span>
            <h2 className="font-headline-lg text-headline-lg text-on-surface font-bold">
              How SkyBot Works in 3 Simple Steps
            </h2>
            <p className="font-body-md text-body-md text-on-surface-variant">
              No awkward haggling or fake coupon codes. Experience zero-friction price discovery
              built for practical parenting.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Step 1 */}
            <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-[0_6px_0_#c4e7ff] flex flex-col justify-between">
              <div className="flex flex-col gap-3">
                <div className="w-12 h-12 rounded-full bg-primary-fixed flex items-center justify-center text-primary font-headline-md text-headline-md font-bold">
                  01
                </div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                  Pick Any Eligible Product
                </h3>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  Tap the golden “Bargain” button on any product card, detail page, or category aisle.
                </p>
              </div>
              <div className="mt-6 pt-3 border-t border-surface-container flex items-center gap-2 text-primary font-label-sm text-label-sm font-bold">
                <Icon name="check_circle" size={16} />
                <span>400+ Genuine Catalog Items</span>
              </div>
            </div>

            {/* Step 2 */}
            <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-[0_6px_0_#ffdadc] flex flex-col justify-between">
              <div className="flex flex-col gap-3">
                <div className="w-12 h-12 rounded-full bg-secondary-fixed flex items-center justify-center text-secondary font-headline-md text-headline-md font-bold">
                  02
                </div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                  Offer Your Target Price
                </h3>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  Type your offer or tap one of our quick suggestion chips. SkyBot evaluates margins up to 3 rounds.
                </p>
              </div>
              <div className="mt-6 pt-3 border-t border-surface-container flex items-center gap-2 text-secondary font-label-sm text-label-sm font-bold">
                <Icon name="speed" size={16} />
                <span>Sub-Second Server Evaluation</span>
              </div>
            </div>

            {/* Step 3 */}
            <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-[0_6px_0_#ffdf9f] flex flex-col justify-between">
              <div className="flex flex-col gap-3">
                <div className="w-12 h-12 rounded-full bg-tertiary-fixed flex items-center justify-center text-tertiary font-headline-md text-headline-md font-bold">
                  03
                </div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                  Apply Directly to Cart
                </h3>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  Once an offer is accepted, tap “Apply to Cart”. The discounted price is locked seamlessly in your basket.
                </p>
              </div>
              <div className="mt-6 pt-3 border-t border-surface-container flex items-center gap-2 text-tertiary font-label-sm text-label-sm font-bold">
                <Icon name="lock_open" size={16} />
                <span>Zero Coupon Stacking Hassle</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Simulator Section */}
      <section className="w-full px-4 md:px-10 py-12" id="simulator">
        <div className="max-w-6xl mx-auto flex flex-col gap-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-primary font-label-sm text-label-sm uppercase tracking-wider font-bold">
                <Icon name="model_training" size={18} />
                <span>Live Interactive Sandbox</span>
              </div>
              <h2 className="font-headline-lg text-headline-lg text-on-surface font-bold">
                Test SkyBot Right Here
              </h2>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-xl">
                Experience real negotiation without commitment. Send counter-offers below to see how our rules hold.
              </p>
            </div>
            <button
              onClick={resetSandbox}
              className="self-start md:self-end inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container text-on-surface font-label-sm text-label-sm hover:bg-surface-container-high transition-all shadow-[0_2px_0_#bfc8ce]"
            >
              <Icon name="restart_alt" size={16} />
              <span>Reset Sandbox</span>
            </button>
          </div>

          {/* Sandbox Two-Column Container */}
          <div className="w-full bg-surface-container-lowest rounded-2xl shadow-[0_8px_0_#c4e7ff] p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 border border-surface-container">
            {/* Left: Product Card */}
            <div className="lg:col-span-5 bg-surface-container-low rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-sm text-label-sm font-bold">
                    Sandbox Sample
                  </span>
                  <span className="text-on-surface-variant font-label-sm text-label-sm font-bold">
                    In Stock
                  </span>
                </div>

                <div className="w-full h-52 rounded-lg bg-white flex items-center justify-center overflow-hidden relative shadow-inner mb-4">
                  {product?.image_url ? (
                    <Image
                      src={product.image_url}
                      alt={product.name}
                      width={220}
                      height={220}
                      className="object-contain"
                    />
                  ) : (
                    <Icon name="toys" size={64} className="text-primary" />
                  )}
                </div>

                <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                  {product?.name || "Montessori Wooden Stacking Rings"}
                </h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1 line-clamp-2">
                  {product?.description || "Smooth natural wooden stacking set with organic non-toxic finishes."}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-surface-container flex flex-col gap-2">
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="font-body-sm text-body-sm text-outline line-through">
                      ₹{product?.mrp ? product.mrp.toFixed(0) : "1,124"}
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className="font-headline-lg text-headline-lg text-primary font-bold">
                        ₹{product?.price ? product.price.toFixed(0) : "899"}
                      </span>
                      <span className="font-label-sm text-label-sm text-secondary font-bold">
                        Listed Price
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-label-sm text-label-sm text-outline">Negotiation Floor</span>
                    <p className="font-label-md text-label-md text-tertiary font-bold">
                      Strict Min Price
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Interactive Chat Interface */}
            <div className="lg:col-span-7 flex flex-col h-[480px] bg-surface rounded-xl p-4 border border-surface-container">
              {/* Chat Header */}
              <div className="flex items-center justify-between pb-3 border-b border-surface-container">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-[#00668a] text-white flex items-center justify-center">
                    <Icon name="smart_toy" size={18} className="text-white" />
                  </div>
                  <div>
                    <span className="font-label-md text-label-md text-on-surface font-bold flex items-center gap-1">
                      SkyBot Negotiator
                      <span className="w-2 h-2 rounded-full bg-green-500 inline-block"></span>
                    </span>
                    <span className="font-label-sm text-[11px] text-outline">
                      3-Round Bargaining Sandbox
                    </span>
                  </div>
                </div>
                <span className="font-label-sm text-label-sm bg-surface-container-high px-2.5 py-0.5 rounded-full text-on-surface-variant">
                  Interactive Mode
                </span>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto py-4 flex flex-col gap-3 pr-1">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${
                      m.sender === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl p-3 shadow-sm ${
                        m.sender === "user"
                          ? "bg-[#004d69] text-white rounded-tr-none"
                          : "bg-surface-container-lowest text-on-surface rounded-tl-none border border-surface-container"
                      }`}
                    >
                      <p className="font-body-sm text-body-sm leading-relaxed">{m.text}</p>
                      {m.dealPrice && (
                        <div className="mt-2 pt-2 border-t border-surface-container/30 flex items-center justify-between gap-3">
                          <span className="font-label-md text-label-md font-bold text-primary">
                            Bargained: ₹{m.dealPrice} (Save ₹{m.savings})
                          </span>
                          <button
                            onClick={() => handleApplyToCart(m.dealPrice!)}
                            className="px-3 py-1 rounded-full btn-add-action text-white font-label-sm text-label-sm shadow-[0_2px_0_#730425] active:translate-y-0.5"
                          >
                            Apply to Cart
                          </button>
                        </div>
                      )}
                    </div>
                    <span className="font-label-sm text-[10px] text-outline px-1 mt-1">
                      {m.timestamp}
                    </span>
                  </div>
                ))}
                {loading && (
                  <div className="flex items-center gap-2 text-outline font-label-sm text-label-sm italic p-2">
                    <span className="animate-spin">⏳</span>
                    <span>SkyBot is evaluating margins...</span>
                  </div>
                )}
                {appliedToCart && (
                  <div className="p-2 bg-green-100 text-green-800 rounded-lg font-label-sm text-label-sm text-center font-bold animate-pulse">
                    ✓ Applied to cart successfully!
                  </div>
                )}
              </div>

              {/* Chat Input & Suggested Chips */}
              <div className="pt-3 border-t border-surface-container flex flex-col gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-label-sm">
                  <span className="text-outline font-bold text-[11px] whitespace-nowrap">Tap:</span>
                  {suggestions.map((amt) => (
                    <button
                      key={amt}
                      onClick={() => handleSubmitOffer(amt)}
                      className="px-2.5 py-1 rounded-full bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-bold whitespace-nowrap transition-colors"
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1 flex items-center bg-surface-container-lowest rounded-full px-3 py-2 border border-surface-container-high focus-within:border-primary">
                    <span className="font-bold text-primary mr-1">₹</span>
                    <input
                      type="number"
                      value={offerInput}
                      onChange={(e) => setOfferInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && offerInput) {
                          handleSubmitOffer(Number(offerInput));
                        }
                      }}
                      placeholder="Enter target price..."
                      className="w-full bg-transparent outline-none font-body-sm text-body-sm text-on-surface font-bold"
                    />
                  </div>
                  <button
                    onClick={() => offerInput && handleSubmitOffer(Number(offerInput))}
                    disabled={!offerInput || loading}
                    className="w-10 h-10 rounded-full btn-primary-action text-white flex items-center justify-center shadow-[0_3px_0_#004965] active:translate-y-0.5 disabled:opacity-50"
                  >
                    <Icon name="send" size={18} className="text-white" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="w-full px-4 md:px-10 py-12 bg-surface-container-low/40">
        <div className="max-w-4xl mx-auto flex flex-col gap-6">
          <div className="text-center">
            <h2 className="font-headline-lg text-headline-lg text-on-surface font-bold">
              Frequently Asked Questions
            </h2>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1">
              Everything you need to know about SkyB's algorithm-assisted shopping.
            </p>
          </div>

          <div className="flex flex-col gap-3 mt-4">
            {[
              {
                q: "Does SkyBot generate fake coupon codes?",
                a: "Never. SkyBot works directly through real-time session discovery and adjusts line items directly in your basket. No promotional voucher leaks or expiring codes.",
              },
              {
                q: "Can I stack coupon codes on bargained items?",
                a: "No. To protect vendor sustainability and ensure strict price floors, bargained cart items are exempt from additional checkout coupon codes. Coupons apply only to standard listed items.",
              },
              {
                q: "How many bargaining rounds can I make per session?",
                a: "SkyBot allows up to 3 evaluation rounds per session. If an agreement cannot be reached after 3 rounds, the session concludes with our best possible counter-offer.",
              },
              {
                q: "Is there a minimum price floor?",
                a: "Yes. Every product has a strict backend minimum price floor (min_price). SkyBot will never accept or counter-offer below this threshold under any circumstances.",
              },
            ].map((item, idx) => (
              <div
                key={idx}
                className="bg-surface-container-lowest rounded-xl p-4 shadow-sm border border-surface-container"
              >
                <button
                  onClick={() => setFaqOpen((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                  className="w-full flex items-center justify-between text-left font-headline-sm text-[16px] text-on-surface font-bold"
                >
                  <span>{item.q}</span>
                  <Icon
                    name={faqOpen[idx] ? "expand_less" : "expand_more"}
                    size={20}
                    className="text-primary flex-shrink-0"
                  />
                </button>
                {faqOpen[idx] && (
                  <p className="mt-2 pt-2 border-t border-surface-container font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                    {item.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
