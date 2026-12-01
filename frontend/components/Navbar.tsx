"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
import Icon from "@/components/Icon";
import CategoryDrawer from "@/components/CategoryDrawer";
import { SkyBCloudLogo } from "@/components/SplashLogo";
import { useSkyBot } from "@/context/SkyBotContext";
import {
  CATEGORIES,
  AGE_GROUPS,
  PRICE_BANDS,
  COLLECTIONS,
  CategoryConfig,
  CATEGORY_PRICE_COUNTS,
} from "@/config/navigation";
import { api, getToken, getCurrentStoredUser, removeToken } from "@/lib/api";
import { detectLiveAddress, getStoredLiveAddress } from "@/lib/location";

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { openSkyBot } = useSkyBot();

  // Mobile drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

  // Auth & user state
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  // Cart & Wishlist counters (real data from API, guests see 0/no count)
  const [cartCount, setCartCount] = useState<number>(0);
  const [cartSubtotal, setCartSubtotal] = useState<number>(0);
  const [wishlistCount, setWishlistCount] = useState<number>(0);

  // Pincode & live location state (client-side only, 6 digits)
  const [pincode, setPincode] = useState("");
  const [liveCity, setLiveCity] = useState("");
  const [isPincodeModalOpen, setIsPincodeModalOpen] = useState(false);
  const [pincodeInput, setPincodeInput] = useState("");
  const [pincodeError, setPincodeError] = useState("");
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchCategory, setSearchCategory] = useState("all");
  const [isVisualSearching, setIsVisualSearching] = useState(false);
  const visualInputRef = useRef<HTMLInputElement>(null);

  const handleVisualFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsVisualSearching(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Failed to read image"));
        reader.readAsDataURL(file);
      });
      const res = await api.visualSearch({
        filename: file.name,
        content_type: file.type || "image/jpeg",
        image_base64: base64,
      });
      const kw = res?.keywords || "baby";
      setSearchQuery(kw);
      setIsMobileSearchOpen(false);
      router.push(`/category/all?q=${encodeURIComponent(kw)}`);
    } catch {
      router.push(`/category/all?q=baby`);
    } finally {
      setIsVisualSearching(false);
      if (e.target) e.target.value = "";
    }
  };

  // Mega-menu state
  const [activeMenuTab, setActiveMenuTab] = useState<string | null>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const megaMenuRef = useRef<HTMLDivElement>(null);

  // Sync auth & counts
  const loadUserData = useCallback(async () => {
    const token = getToken();
    if (token) {
      setIsLoggedIn(true);
      setUser(getCurrentStoredUser());

      try {
        const [cartRes, wishRes] = await Promise.all([
          api.getCart().catch(() => null),
          api.getWishlist().catch(() => null),
        ]);

        if (cartRes && cartRes.items) {
          const totalQty = cartRes.items.reduce(
            (acc: number, item: any) => acc + (item.quantity || 1),
            0
          );
          setCartCount(totalQty);
          setCartSubtotal(cartRes.total_amount || 0);
        } else {
          setCartCount(0);
          setCartSubtotal(0);
        }

        if (Array.isArray(wishRes)) {
          setWishlistCount(wishRes.length);
        } else {
          setWishlistCount(0);
        }
      } catch (err) {
        console.error("Failed to sync header counts", err);
      }
    } else {
      setIsLoggedIn(false);
      setUser(null);
      setCartCount(0);
      setCartSubtotal(0);
      setWishlistCount(0);
    }
  }, []);

  useEffect(() => {
    loadUserData();

    // Listen for custom events
    const handleCartUpdated = () => loadUserData();
    const handleWishlistUpdated = () => loadUserData();
    const handleAuthChange = () => loadUserData();

    window.addEventListener("cart-updated", handleCartUpdated);
    window.addEventListener("wishlist-updated", handleWishlistUpdated);
    window.addEventListener("auth-changed", handleAuthChange);
    window.addEventListener("skyb_auth_change", handleAuthChange);

    // Load saved pincode & live address
    const syncLocation = () => {
      const savedPin = localStorage.getItem("skyb_pincode");
      if (savedPin && /^\d{6}$/.test(savedPin)) {
        setPincode(savedPin);
      }
      const live = getStoredLiveAddress();
      if (live?.city) {
        setLiveCity(live.city);
      }
    };
    syncLocation();
    window.addEventListener("skyb-location-updated", syncLocation);

    return () => {
      window.removeEventListener("cart-updated", handleCartUpdated);
      window.removeEventListener("wishlist-updated", handleWishlistUpdated);
      window.removeEventListener("auth-changed", handleAuthChange);
      window.removeEventListener("skyb_auth_change", handleAuthChange);
      window.removeEventListener("skyb-location-updated", syncLocation);
    };
  }, [loadUserData]);

  // Route change closes mega-menu, drawer, mobile search, profile dropdown
  useEffect(() => {
    setActiveMenuTab(null);
    setIsDrawerOpen(false);
    setIsMobileSearchOpen(false);
    setIsProfileDropdownOpen(false);
  }, [pathname]);

  // Click-outside listener for profile dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        profileDropdownRef.current &&
        !profileDropdownRef.current.contains(e.target as Node)
      ) {
        setIsProfileDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    setIsProfileDropdownOpen(false);
    removeToken();
    setIsLoggedIn(false);
    setUser(null);
    setCartCount(0);
    setCartSubtotal(0);
    setWishlistCount(0);
    router.push("/login");
  };

  // Keyboard accessibility: Escape key closes mega menu and profile menu
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveMenuTab(null);
        setIsPincodeModalOpen(false);
        setIsMobileSearchOpen(false);
        setIsProfileDropdownOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Hover intent handling (150ms delay)
  const handleMouseEnterTab = (tabSlug: string) => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => {
      setActiveMenuTab(tabSlug);
    }, 150);
  };

  const handleMouseLeaveNav = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => {
      setActiveMenuTab(null);
    }, 150);
  };

  // Search submission submits to /category/all?q=<text>
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    const params = new URLSearchParams();
    params.set("q", searchQuery.trim());
    if (searchCategory !== "all") {
      params.set("category_slug", searchCategory);
    }
    router.push(`/category/all?${params.toString()}`);
    setIsMobileSearchOpen(false);
  };

  // Pincode validation & save (6 digits, client-side only)
  const handleSavePincode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pincodeInput.trim();
    if (!/^\d{6}$/.test(clean)) {
      setPincodeError("Please enter a valid 6-digit Indian PIN code.");
      return;
    }
    setPincode(clean);
    localStorage.setItem("skyb_pincode", clean);
    setIsPincodeModalOpen(false);
    setPincodeInput("");
    setPincodeError("");
  };

  // Require auth helper
  const handleAuthAction = (e: React.MouseEvent, targetPath: string) => {
    if (!isLoggedIn) {
      e.preventDefault();
      router.push(`/login?next=${encodeURIComponent(targetPath)}`);
    }
  };

  // Active category config for mega menu
  const activeCategory: CategoryConfig | undefined = CATEGORIES.find(
    (c) => c.slug === activeMenuTab
  );

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  // Dynamic price band count caching (queried at runtime from API)
  const [priceBandCounts, setPriceBandCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!activeCategory) return;
    const catSlug = activeCategory.slug;
    PRICE_BANDS.forEach(async (pb) => {
      const cacheKey = `${catSlug}_${pb.maxPrice}`;
      if (priceBandCounts[cacheKey] !== undefined) return;
      try {
        const res = await api.getProductsWithMeta({
          category_slug: catSlug,
          max_price: pb.maxPrice,
          limit: 1,
        });
        const total = res.meta?.total ?? 0;
        setPriceBandCounts((prev) => ({ ...prev, [cacheKey]: total }));
      } catch {
        // Ignore network errors
      }
    });
  }, [activeCategory, priceBandCounts]);

  return (
    <>
      <header className="fixed top-0 left-0 w-full z-40 bg-surface-container-lowest shadow-[0_4px_16px_rgba(0,30,44,0.06)]">
        <div className="w-full">
          {/* -------------------------------------------------------------
              MOBILE TOP BAR (Item 18: Hamburger, centered logo, search, bot, cart, avatar)
             ------------------------------------------------------------- */}
          <div className="h-14 w-full px-3 flex items-center justify-between gap-2 bg-surface-container-lowest md:hidden relative">
            {/* Hamburger (Left) */}
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              aria-label="Open Navigation Drawer"
              className="w-9 h-9 flex items-center justify-center rounded-full text-primary hover:bg-surface-container-high transition-colors active:scale-95 cursor-pointer shrink-0"
            >
              <Icon name="menu" className="w-6 h-6" />
            </button>

            {/* Centered skyB Logo */}
            <Link
              href="/"
              className="flex items-center group cursor-pointer focus:outline-none absolute left-1/2 -translate-x-1/2"
              id="brand-logo-mobile"
            >
              <SkyBCloudLogo className="h-8 w-auto group-hover:scale-105 transition-transform" />
            </Link>

            {/* Right Group: Search, Bargain Bot, Cart with badge, Avatar */}
            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
              {/* Search Toggle Icon */}
              <button
                type="button"
                onClick={() => setIsMobileSearchOpen((prev) => !prev)}
                aria-label="Open Search"
                className="w-8 h-8 flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
              >
                <Icon name="search" className="w-5 h-5" />
              </button>

              {/* Bargain Bot Button: #e1a800, white icon, shadow 0 3px 0 #795900 (Guest redirects to login) */}
              <button
                type="button"
                onClick={(e) => {
                  if (!isLoggedIn) {
                    e.preventDefault();
                    router.push(`/login?next=${encodeURIComponent(pathname || "/")}`);
                    return;
                  }
                  openSkyBot();
                }}
                aria-label="Open Bargain Bot"
                className="w-8 h-8 rounded-full bg-[#e1a800] text-white flex items-center justify-center shadow-[0_5px_0_#795900] active:translate-y-0.5 transition-all cursor-pointer select-none"
                id="mobile-bargain-bot-btn"
              >
                <Icon name="smart_toy" className="w-4 h-4 text-white" />
              </button>

              {/* Cart Button with count badge (no heart wishlist on mobile header) */}
              <Link
                href="/cart"
                onClick={(e) => handleAuthAction(e, "/cart")}
                aria-label="Shopping Cart"
                className="relative w-8 h-8 flex items-center justify-center rounded-full text-primary hover:bg-surface-container transition-colors"
                id="mobile-cart-btn"
              >
                <Icon name="shopping_bag" className="w-5 h-5 text-primary" />
                {isLoggedIn && cartCount > 0 && (
                  <span
                    id="mobile-header-cart-count-badge"
                    className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-[9px] flex items-center justify-center font-extrabold"
                  >
                    {cartCount}
                  </span>
                )}
              </Link>

              {/* Account Avatar */}
              {isLoggedIn ? (
                <button
                  type="button"
                  onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                  className="w-8 h-8 rounded-full bg-[#00668a] text-white flex items-center justify-center shadow-[0_2px_0_#004965] font-bold text-xs"
                  title="Account Menu"
                  id="mobile-profile-btn"
                >
                  {user?.name ? user.name[0].toUpperCase() : <Icon name="person" className="w-4 h-4 text-white" />}
                </button>
              ) : (
                <Link
                  href={`/login?next=${encodeURIComponent(pathname || "/")}`}
                  className="w-8 h-8 rounded-full bg-[#00668a] text-white flex items-center justify-center shadow-[0_2px_0_#004965]"
                  title="Sign In"
                >
                  <Icon name="person" className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>

          {/* Full-width Mobile Search Bar Overlay */}
          {isMobileSearchOpen && (
            <div className="w-full px-3 py-2 bg-surface-container-low border-b border-surface-container md:hidden flex items-center gap-2 animate-in fade-in-50 duration-150">
              <form onSubmit={handleSearchSubmit} className="flex-1 flex items-center bg-surface-container-lowest rounded-full px-3 py-1.5 shadow-[0_2px_0_#d8e3fb]">
                <input
                  type="text"
                  placeholder="Search clothes, toys, feeding..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-transparent font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => visualInputRef.current?.click()}
                  disabled={isVisualSearching}
                  aria-label="Visual Camera Search"
                  title="Search by photo"
                  className="text-primary hover:text-primary/80 cursor-pointer p-1 mr-1 disabled:opacity-50"
                >
                  <Icon name="photo_camera" className="w-4 h-4" />
                </button>
                <button type="submit" aria-label="Search" className="text-primary cursor-pointer p-1">
                  <Icon name="search" className="w-4 h-4" />
                </button>
              </form>
              <button
                type="button"
                onClick={() => setIsMobileSearchOpen(false)}
                className="p-1.5 text-outline hover:text-on-surface rounded-full cursor-pointer"
                aria-label="Close search"
              >
                <Icon name="close" className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* -------------------------------------------------------------
              DESKTOP TOP BAR (md and up)
             ------------------------------------------------------------- */}
          <div className="h-16 w-full px-4 lg:px-8 hidden md:flex items-center justify-between gap-3 bg-surface-container-lowest">
            {/* Left section: Logo + Pincode */}
            <div className="flex items-center gap-3 shrink-0">
              {/* Logo (Links to "/" everywhere) */}
              <Link
                href="/"
                className="flex items-center group cursor-pointer focus:outline-none"
                id="brand-logo"
              >
                <SkyBCloudLogo className="h-10 w-auto group-hover:scale-105 transition-transform" />
              </Link>

              {/* Pincode Deliver To (Desktop) */}
              <button
                type="button"
                onClick={() => {
                  setPincodeInput(pincode);
                  setPincodeError("");
                  setIsPincodeModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-low hover:bg-surface-container rounded-full text-left transition-colors cursor-pointer"
              >
                <Icon name="pin_drop" className="w-4 h-4 text-primary" />
                <div className="flex flex-col text-left leading-tight">
                  {pincode ? (
                    <>
                      <span className="font-label-sm text-[10px] text-on-surface-variant font-bold">
                        Deliver to: {pincode}{liveCity ? ` · ${liveCity}` : ""}
                      </span>
                      <span className="font-label-sm text-[10px] text-primary underline">
                        Edit
                      </span>
                    </>
                  ) : (
                    <span className="font-label-sm text-[11px] text-on-surface font-extrabold">
                      Enter pincode
                    </span>
                  )}
                </div>
              </button>
            </div>

            {/* Center section: Search Bar (Desktop) */}
            <div className="flex-1 max-w-2xl mx-2 flex items-center">
              <form
                onSubmit={handleSearchSubmit}
                className="w-full flex items-center bg-surface-container-low rounded-full p-1 pl-4 shadow-[0_2px_0_#d8e3fb] focus-within:shadow-[0_2px_0_#00668a]"
              >
                <select
                  aria-label="Category Search Filter"
                  value={searchCategory}
                  onChange={(e) => setSearchCategory(e.target.value)}
                  className="bg-transparent text-on-surface-variant font-label-md text-[13px] outline-none cursor-pointer pr-2 border-r border-outline-variant/40"
                >
                  <option value="all">All Categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>

                <input
                  ref={visualInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleVisualFileChange}
                  className="hidden"
                  aria-label="Upload product photo for visual search"
                />

                <input
                  type="text"
                  placeholder="Search clothes, toys, feeding... (e.g. wooden blocks)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-transparent px-3 py-1 font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none"
                />

                <button
                  type="button"
                  onClick={() => visualInputRef.current?.click()}
                  disabled={isVisualSearching}
                  aria-label="Visual Camera Search"
                  title="Search by photo or camera"
                  className="w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high text-[#00668a] flex items-center justify-center shrink-0 mr-1.5 transition-all cursor-pointer disabled:opacity-50"
                >
                  <Icon name={isVisualSearching ? "progress_activity" : "photo_camera"} className={`w-4 h-4 ${isVisualSearching ? "animate-spin" : ""}`} />
                </button>

                <button
                  type="submit"
                  aria-label="Submit search"
                  className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-[0_2px_0_#001e2c] active:translate-y-0.5 transition-all cursor-pointer"
                >
                  <Icon name="search" className="w-4 h-4" />
                </button>
              </form>
            </div>

            {/* Right section: Bargain Bot + Wishlist + Orders + Cart + User */}
            <div className="flex items-center gap-2 lg:gap-3 shrink-0">
              {/* SkyBot Bargain AI Trigger: #e1a800, white text/icon, shadow 0 5px 0 #795900, NO ping dot (Guest redirects to login) */}
              <button
                type="button"
                onClick={(e) => {
                  if (!isLoggedIn) {
                    e.preventDefault();
                    router.push(`/login?next=${encodeURIComponent(pathname || "/")}`);
                    return;
                  }
                  openSkyBot();
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#e1a800] text-white shadow-[0_5px_0_#795900] active:translate-y-0.5 transition-all cursor-pointer select-none"
                id="header-bargain-bot-btn"
              >
                <Icon name="smart_toy" className="w-4 h-4 text-white" />
                <span className="font-label-md text-label-md hidden lg:inline font-bold text-white">
                  Bargain Bot
                </span>
              </button>

              {/* Wishlist Button (Guests redirected to login) */}
              <Link
                href="/wishlist"
                onClick={(e) => handleAuthAction(e, "/wishlist")}
                aria-label="Wishlist"
                className="relative p-2 rounded-full hover:bg-surface-container transition-colors text-on-surface-variant hover:text-on-surface flex items-center justify-center"
              >
                <Icon name="favorite" className="w-5 h-5" />
                {isLoggedIn && wishlistCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-[9px] flex items-center justify-center font-bold">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              {/* Orders Link (Desktop, Guests redirected to login) */}
              <Link
                href="/orders"
                onClick={(e) => handleAuthAction(e, "/orders")}
                className="hidden lg:flex items-center gap-1 px-3 py-1.5 rounded-full hover:bg-surface-container transition-colors text-on-surface-variant hover:text-on-surface"
              >
                <Icon name="package_2" className="w-4 h-4" />
                <span className="font-label-md text-label-md font-bold">Orders</span>
              </Link>

              {/* Cart Button: #00668a, WHITE text, shadow 0 4px 0 #004965 */}
              <Link
                id="desktop-cart-pill"
                href="/cart"
                onClick={(e) => handleAuthAction(e, "/cart")}
                aria-label="Shopping Cart"
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#00668a] hover:brightness-105 transition-all text-white shadow-[0_4px_0_#004965]"
              >
                <div className="relative flex items-center justify-center">
                  <Icon name="shopping_bag" className="w-5 h-5 text-white" />
                  {isLoggedIn && cartCount > 0 && (
                    <span
                      id="header-cart-count-badge"
                      className="absolute -top-1 -right-1.5 w-4 h-4 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-[9px] flex items-center justify-center font-extrabold"
                    >
                      {cartCount}
                    </span>
                  )}
                </div>
                {isLoggedIn ? (
                  <div className="hidden sm:flex flex-col text-left leading-none">
                    <span className="font-label-sm text-[10px] text-white/80">{cartCount} items</span>
                    <span className="font-label-md text-label-md font-extrabold text-white">
                      ₹{Math.round(cartSubtotal).toLocaleString("en-IN")}
                    </span>
                  </div>
                ) : (
                  <span className="hidden sm:inline font-label-md text-label-md font-extrabold text-white">
                    Cart
                  </span>
                )}
              </Link>

              {/* Account Dropdown / Sign In Button: #00668a, white text, shadow 0 4px 0 #004965 */}
              {isLoggedIn ? (
                <div className="flex items-center gap-2 pl-1 relative" ref={profileDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container-low hover:bg-surface-container border border-surface-container-high transition-all text-left shadow-sm active:translate-y-0.5 cursor-pointer"
                    id="user-profile-menu-btn"
                    aria-label="User profile and account menu"
                  >
                    <div className="w-7 h-7 rounded-full bg-[#00668a] flex items-center justify-center text-white font-bold shadow-[0_2px_0_#004965] text-xs">
                      {user?.name ? user.name[0].toUpperCase() : <Icon name="person" className="w-4 h-4 text-white" />}
                    </div>
                    <div className="hidden xl:flex flex-col text-left leading-tight">
                      <span className="font-label-sm text-[12px] text-on-surface font-bold truncate max-w-[110px]">
                        {user?.name || "Priya Sharma"}
                      </span>
                      <span className="font-label-sm text-[9px] uppercase tracking-wider text-primary font-extrabold">
                        {user?.role === "admin" ? "Admin" : "Customer"}
                      </span>
                    </div>
                    <Icon name="expand_more" className="w-4 h-4 text-outline" />
                  </button>

                  {/* Profile Dropdown Menu */}
                  {isProfileDropdownOpen && (
                    <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl bg-surface-container-lowest p-3 shadow-[0_8px_24px_rgba(0,102,138,0.15)] border border-surface-container z-50 flex flex-col gap-2">
                      <div className="p-2.5 bg-surface-container-low rounded-xl flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-[#00668a] flex items-center justify-center text-white font-bold shadow-[0_2px_0_#004965] text-sm shrink-0">
                          {user?.name ? user.name[0].toUpperCase() : "U"}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="font-label-md text-[13px] text-on-surface font-bold truncate">
                            {user?.name || "Priya Sharma"}
                          </span>
                          <span className="font-body-sm text-[11px] text-on-surface-variant truncate">
                            {user?.email || "parent@skyb.com"}
                          </span>
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider w-fit bg-primary-fixed text-primary">
                            {user?.role === "admin" ? "Store Administrator" : "Customer Account"}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1 pt-1">
                        <Link
                          href="/account"
                          onClick={() => setIsProfileDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-on-surface hover:bg-surface-container text-xs font-bold transition-colors"
                        >
                          <Icon name="person" size={16} className="text-primary" />
                          <span>My Profile</span>
                        </Link>
                        <Link
                          href="/orders"
                          onClick={() => setIsProfileDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-on-surface hover:bg-surface-container text-xs font-bold transition-colors"
                        >
                          <Icon name="inventory_2" size={16} className="text-primary" />
                          <span>My Orders</span>
                        </Link>
                        <Link
                          href="/account/child"
                          onClick={() => setIsProfileDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-on-surface hover:bg-surface-container text-xs font-bold transition-colors"
                        >
                          <Icon name="family_restroom" size={16} className="text-primary" />
                          <span>Child Profile</span>
                        </Link>
                        {user?.role === "admin" && (
                          <Link
                            href="/admin"
                            onClick={() => setIsProfileDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-primary-fixed/30 text-primary hover:bg-primary-fixed/50 text-xs font-bold transition-colors border border-primary/20"
                          >
                            <Icon name="dashboard" size={16} className="text-primary" />
                            <span>Admin Dashboard</span>
                          </Link>
                        )}
                      </div>

                      <div className="pt-2 border-t border-surface-container">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#fe7488] text-white font-label-md text-xs font-bold shadow-[0_3px_0_#730425] active:translate-y-0.5 hover:brightness-105 transition-all cursor-pointer"
                        >
                          <Icon name="logout" size={16} className="text-white" />
                          <span>Logout</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  id="desktop-signin-btn"
                  href={`/login?next=${encodeURIComponent(pathname || "/")}`}
                  className="px-4 py-1.5 rounded-full bg-[#00668a] text-white font-label-md text-[13px] font-bold shadow-[0_4px_0_#004965] hover:brightness-105 active:translate-y-0.5 transition-all"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>

          {/* Sub-Header Categories Navigation Bar (Desktop) */}
          <div
            className="h-11 w-full px-4 lg:px-8 bg-surface-container-low border-t border-surface-container/60 overflow-x-auto hidden md:flex items-center justify-between no-scrollbar relative"
            onMouseLeave={handleMouseLeaveNav}
          >
            <nav className="flex items-center gap-1 min-w-max py-0.5">
              {/* All Categories trigger */}
              <button
                type="button"
                onMouseEnter={() => handleMouseEnterTab("all")}
                onFocus={() => setActiveMenuTab("all")}
                onClick={() => router.push("/category/all")}
                className={`flex items-center gap-1 px-3 py-1 rounded-full font-label-md text-[13px] transition-all cursor-pointer ${
                  activeMenuTab === "all" || pathname === "/category/all"
                    ? "bg-primary text-on-primary font-bold shadow-[0_2px_0_#004965]"
                    : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                }`}
              >
                <Icon name="widgets" className="w-4 h-4" />
                <span>All Categories</span>
                <Icon name="expand_more" className="w-3.5 h-3.5" />
              </button>

              {/* Department tabs */}
              {CATEGORIES.map((cat) => {
                const isActive = activeMenuTab === cat.slug || pathname.includes(cat.slug);
                return (
                  <button
                    key={cat.slug}
                    id={`category-tab-${cat.slug}`}
                    type="button"
                    onMouseEnter={() => handleMouseEnterTab(cat.slug)}
                    onFocus={() => setActiveMenuTab(cat.slug)}
                    onClick={() => router.push(`/category/${cat.slug}`)}
                    className={`px-3 py-1 rounded-full font-label-md text-[13px] transition-all cursor-pointer ${
                      isActive
                        ? "bg-primary text-on-primary font-bold shadow-[0_2px_0_#004965]"
                        : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}

              {/* Top Deals virtual link */}
              <Link
                href="/deals"
                className="flex items-center gap-1 px-3 py-1 rounded-full text-on-secondary-container bg-secondary-fixed hover:bg-secondary-fixed-dim font-label-md text-[13px] font-bold transition-all ml-1 shadow-[0_2px_0_#ffb2b9]"
              >
                <Icon name="local_fire_department" className="w-4 h-4 text-secondary" />
                <span>Top Deals</span>
              </Link>
            </nav>
          </div>
        </div>

        {/* -------------------------------------------------------------
            DESKTOP MEGA-MENU (Opens on hover / focus, Esc closes, 150ms delay)
           ------------------------------------------------------------- */}
        {activeMenuTab && (
          <div
            id="desktop-megamenu"
            role="region"
            aria-label="Department Mega Menu"
            ref={megaMenuRef}
            onMouseEnter={() => {
              if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
            }}
            onMouseLeave={handleMouseLeaveNav}
            className="absolute top-full left-0 w-full bg-surface-container-lowest border-t-2 border-primary-container shadow-[0_16px_32px_rgba(0,30,44,0.14)] z-50 animate-in fade-in-50 duration-150"
          >
            <div className="max-w-7xl mx-auto px-8 py-6">
              <div className="grid grid-cols-12 gap-8">
                {/* Column 1: Subcategories / Department listing (5 cols) */}
                <div className="col-span-5 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-surface-container">
                    <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                      {activeCategory ? activeCategory.name : "Departments & Aisles"}
                    </h3>
                    <Link
                      href={activeCategory ? `/category/${activeCategory.slug}` : "/category/all"}
                      className="font-label-sm text-[12px] text-primary hover:underline font-bold"
                    >
                      View All
                    </Link>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {activeCategory ? (
                      activeCategory.subcategories.map((sub) => (
                        <Link
                          key={sub}
                          href={`/category/${activeCategory.slug}?subcategory=${encodeURIComponent(
                            sub
                          )}`}
                          className="px-2.5 py-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-low font-body-sm text-[13px] transition-colors flex items-center justify-between group"
                        >
                          <span>{sub}</span>
                          <Icon
                            name="chevron_right"
                            className="w-3.5 h-3.5 text-outline opacity-0 group-hover:opacity-100 transition-opacity"
                          />
                        </Link>
                      ))
                    ) : (
                      CATEGORIES.map((c) => (
                        <Link
                          key={c.slug}
                          href={`/category/${c.slug}`}
                          className="px-2.5 py-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-low font-label-md text-[13px] font-bold transition-colors flex items-center justify-between group"
                        >
                          <span>{c.name}</span>
                          <Icon
                            name="chevron_right"
                            className="w-3.5 h-3.5 text-outline opacity-0 group-hover:opacity-100"
                          />
                        </Link>
                      ))
                    )}
                  </div>
                </div>

                {/* Column 2: Shop by Age (4 cols) */}
                <div className="col-span-4 space-y-3 border-l border-surface-container pl-6">
                  <div className="pb-2 border-b border-surface-container">
                    <h3 className="font-headline-sm text-headline-sm text-primary font-bold flex items-center gap-1.5">
                      <Icon name="cake" className="w-4 h-4 text-tertiary-container" />
                      <span>Shop by Age</span>
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {AGE_GROUPS.map((ag) => (
                      <Link
                        key={ag.slug}
                        href={`/age/${ag.slug}`}
                        className="p-2 rounded-xl bg-surface-container-low hover:bg-surface-container hover:text-primary font-label-sm text-[12px] font-bold transition-all shadow-[0_2px_0_#dee8ff] active:translate-y-0.5 flex items-center gap-1.5"
                      >
                        <span className="w-2 h-2 rounded-full bg-primary" />
                        <span className="truncate">{ag.label}</span>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Column 3: Shop by Price & Collections (3 cols) */}
                <div className="col-span-3 space-y-4 border-l border-surface-container pl-6">
                  {/* Shop by Price */}
                  <div>
                    <h4 className="font-label-md text-label-md text-on-surface font-extrabold mb-2">
                      Shop by Price
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {PRICE_BANDS.filter((pb) => {
                        if (activeCategory) {
                          const count = CATEGORY_PRICE_COUNTS[activeCategory.slug]?.[pb.maxPrice];
                          return count !== undefined ? count > 0 : true;
                        }
                        return true;
                      }).map((pb) => {
                        const targetCat = activeCategory ? activeCategory.slug : "all";
                        return (
                          <Link
                            key={pb.maxPrice}
                            href={`/category/${targetCat}?max_price=${pb.maxPrice}`}
                            className="px-2.5 py-1 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface font-label-sm text-[11px] font-bold shadow-[0_1px_0_#bdc8d1]"
                          >
                            {pb.label}
                          </Link>
                        );
                      })}
                    </div>
                  </div>

                  {/* Collections */}
                  <div className="space-y-2 pt-2 border-t border-surface-container">
                    <h4 className="font-label-md text-label-md text-on-surface font-extrabold">
                      Curated Collections
                    </h4>
                    <div className="space-y-1.5">
                      {COLLECTIONS.filter((col) => {
                        if (col.slug === "combos" && activeCategory) {
                          return activeCategory.subcategories.includes("Combo Packs");
                        }
                        return true;
                      }).map((col) => {
                        const href = activeCategory
                          ? col.slug === "combos"
                            ? `/category/${activeCategory.slug}?subcategory=Combo+Packs`
                            : col.slug === "bestsellers"
                            ? `/category/${activeCategory.slug}?sort=popular`
                            : col.slug === "new-arrivals"
                            ? `/category/${activeCategory.slug}?sort=newest`
                            : `/category/${activeCategory.slug}`
                          : col.href;
                        return (
                          <Link
                            key={col.slug}
                            href={href}
                            className="flex items-center gap-2 p-2 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors shadow-[0_2px_0_#dee8ff]"
                          >
                            <div className="w-7 h-7 rounded-full bg-primary-fixed flex items-center justify-center text-primary">
                              <Icon name={col.icon} className="w-3.5 h-3.5" />
                            </div>
                            <div>
                              <div className="font-label-sm text-[12px] font-bold text-on-surface">
                                {col.label}
                              </div>
                              <div className="font-body-sm text-[10px] text-outline">
                                {col.description}
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Category Drawer */}
      <CategoryDrawer isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />

      {/* Client-side Pincode Modal */}
      {isPincodeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-inverse-surface/60 backdrop-blur-xs"
            onClick={() => setIsPincodeModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-sm rounded-xl bg-surface-container-lowest p-6 shadow-[0_8px_24px_rgba(0,30,44,0.16)] border-2 border-primary-container">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Icon name="pin_drop" className="w-5 h-5 text-primary" />
                <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface">
                  Delivery Location
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPincodeModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-surface-container text-outline flex items-center justify-center cursor-pointer"
              >
                <Icon name="close" className="w-4 h-4" />
              </button>
            </div>

            <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">
              Enter your 6-digit PIN code or detect your current location to check shipping rates.
            </p>

            <button
              type="button"
              onClick={async () => {
                setPincodeError("");
                setIsDetectingLocation(true);
                try {
                  const detected = await detectLiveAddress();
                  if (detected.pincode) {
                    setPincode(detected.pincode);
                    setPincodeInput(detected.pincode);
                  }
                  if (detected.city) {
                    setLiveCity(detected.city);
                  }
                  setIsPincodeModalOpen(false);
                } catch (err: any) {
                  setPincodeError(err?.message || "Could not detect location.");
                } finally {
                  setIsDetectingLocation(false);
                }
              }}
              disabled={isDetectingLocation}
              className="w-full mb-3 py-2.5 px-4 rounded-full bg-[#e6eeff] hover:bg-[#dce7ff] text-[#00668a] font-label-md text-label-md font-bold shadow-[0_2px_0_#bdc8d1] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>{isDetectingLocation ? "Detecting..." : "📍 Use Current Location"}</span>
            </button>

            <form onSubmit={handleSavePincode} className="space-y-3">
              <input
                type="text"
                maxLength={6}
                placeholder="Enter 6-digit PIN"
                value={pincodeInput}
                onChange={(e) => {
                  setPincodeInput(e.target.value.replace(/\D/g, ""));
                  setPincodeError("");
                }}
                className="w-full h-11 px-4 rounded-full bg-surface-container-low border border-surface-container-high font-headline-sm text-headline-sm text-on-surface tracking-widest text-center focus:outline-none focus:border-primary shadow-[0_2px_0_#bdc8d1]"
                autoFocus
              />

              {pincodeError && (
                <p className="font-label-sm text-[12px] text-error font-bold text-center">
                  {pincodeError}
                </p>
              )}

              <p className="font-label-sm text-[11px] text-primary text-center font-bold">
                {liveCity
                  ? `Same-Day / Quick delivery available in ${liveCity}`
                  : "Standard delivery in 3-5 business days"}
              </p>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsPincodeModalOpen(false)}
                  className="flex-1 py-2.5 rounded-full bg-surface-container text-on-surface font-label-md text-label-md font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-full btn-primary-action font-label-md text-label-md font-bold cursor-pointer"
                >
                  Save PIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
