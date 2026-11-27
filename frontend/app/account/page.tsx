"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, getCurrentStoredUser } from "@/lib/api";
import Icon from "@/components/Icon";

const SHOW_DEMO_SWITCHER = process.env.NEXT_PUBLIC_DEMO_SWITCHER === "1";
const DEMO_CUSTOMER_EMAIL = process.env.NEXT_PUBLIC_DEMO_CUSTOMER_EMAIL || "";
const DEMO_CUSTOMER_PASSWORD = process.env.NEXT_PUBLIC_DEMO_CUSTOMER_PASSWORD || "";
const DEMO_ADMIN_EMAIL = process.env.NEXT_PUBLIC_DEMO_ADMIN_EMAIL || "";
const DEMO_ADMIN_PASSWORD = process.env.NEXT_PUBLIC_DEMO_ADMIN_PASSWORD || "";

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [switchLoading, setSwitchLoading] = useState(false);

  useEffect(() => {
    function loadUser() {
      try {
        const u = getCurrentStoredUser();
        if (!u) {
          router.push("/login?next=/account");
        } else {
          setUser(u);
        }
      } catch {
        router.push("/login?next=/account");
      } finally {
        setLoading(false);
      }
    }
    loadUser();
  }, [router]);

  const handleLogout = () => {
    api.logout();
    window.location.href = "/login";
  };

  const handleSwitchToAdmin = async () => {
    if (!DEMO_ADMIN_EMAIL || !DEMO_ADMIN_PASSWORD) {
      alert("Demo admin credentials are not configured.");
      return;
    }
    setSwitchLoading(true);
    try {
      await api.login(DEMO_ADMIN_EMAIL, DEMO_ADMIN_PASSWORD);
      window.location.href = "/admin";
    } catch (err: any) {
      alert("Failed to switch to Admin: " + (err.message || "Unknown error"));
    } finally {
      setSwitchLoading(false);
    }
  };

  const handleSwitchToCustomer = async () => {
    if (!DEMO_CUSTOMER_EMAIL || !DEMO_CUSTOMER_PASSWORD) {
      alert("Demo customer credentials are not configured.");
      return;
    }
    setSwitchLoading(true);
    try {
      await api.login(DEMO_CUSTOMER_EMAIL, DEMO_CUSTOMER_PASSWORD);
      window.location.href = "/";
    } catch (err: any) {
      alert("Failed to switch to Customer: " + (err.message || "Unknown error"));
    } finally {
      setSwitchLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="font-label-md text-primary font-bold animate-pulse">
          Loading skyB Account...
        </div>
      </div>
    );
  }

  const isAdmin = user?.role === "admin";

  return (
    <div className="min-h-screen bg-[#f8f9ff] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs font-bold text-outline">
          <Link href="/" className="hover:text-primary transition-colors">Home</Link>
          <Icon name="chevron_right" size={14} />
          <span className="text-primary">My Account</span>
        </div>

        {/* User Profile Card */}
        <div className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-[0_8px_0_#d5e3fc] border border-surface-container flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#00668a] text-white flex items-center justify-center font-headline-lg text-2xl sm:text-3xl font-extrabold shadow-[0_4px_0_#004965] shrink-0">
              {user?.name ? user.name[0].toUpperCase() : "U"}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-headline-md text-xl sm:text-2xl text-on-surface font-extrabold">
                  {user?.name || "Priya Sharma"}
                </h1>
                <span className={`px-2.5 py-0.5 rounded-full font-label-sm text-[10px] font-extrabold uppercase tracking-wider ${
                  isAdmin ? "bg-secondary-fixed text-secondary shadow-[0_1px_0_#fe7488]" : "bg-primary-fixed text-primary shadow-[0_1px_0_#7bd0ff]"
                }`}>
                  {isAdmin ? "Store Administrator" : "Customer Account"}
                </span>
              </div>
              <p className="font-body-sm text-sm text-on-surface-variant mt-0.5">
                {user?.email || "parent@skyb.com"}
              </p>
              <p className="font-label-sm text-xs text-outline mt-1">
                Account ID: #{user?.id || 2} • Active Session
              </p>
            </div>
          </div>

          {/* Logout Action */}
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#fe7488] text-white font-label-md text-sm font-bold shadow-[0_4px_0_#730425] hover:brightness-105 active:translate-y-0.5 transition-all cursor-pointer self-stretch sm:self-auto justify-center"
          >
            <Icon name="logout" size={18} />
            <span>Log Out</span>
          </button>
        </div>

        {/* Demo Role Switcher Callout (only when NEXT_PUBLIC_DEMO_SWITCHER=1) */}
        {SHOW_DEMO_SWITCHER && (
          <div className="bg-surface-container-low rounded-3xl p-6 shadow-[0_6px_0_#c3e8ff] border border-surface-container flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#00668a] text-white flex items-center justify-center shrink-0 shadow-[0_2px_0_#004965]">
                <Icon name="swap_horiz" size={20} />
              </div>
              <div>
                <h3 className="font-headline-sm text-sm sm:text-base text-on-surface font-bold">
                  Academic Demo: One-Click Role Switcher
                </h3>
                <p className="font-body-sm text-xs text-on-surface-variant">
                  Current active role: <span className="font-bold text-primary">{isAdmin ? "Admin" : "Customer"}</span>. Switch instantly without entering passwords.
                </p>
              </div>
            </div>

            {isAdmin ? (
              <button
                type="button"
                disabled={switchLoading}
                onClick={handleSwitchToCustomer}
                className="px-5 py-2.5 rounded-full bg-[#00668a] text-white font-label-md text-xs sm:text-sm font-bold shadow-[0_4px_0_#004965] hover:brightness-105 active:translate-y-0.5 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 self-stretch sm:self-auto justify-center"
              >
                <Icon name="person" size={16} />
                <span>{switchLoading ? "Switching..." : "Switch to Customer"}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={switchLoading}
                onClick={handleSwitchToAdmin}
                className="px-5 py-2.5 rounded-full bg-[#e1a800] text-white font-label-md text-xs sm:text-sm font-bold shadow-[0_4px_0_#795900] hover:brightness-105 active:translate-y-0.5 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 self-stretch sm:self-auto justify-center"
              >
                <Icon name="admin_panel_settings" size={16} />
                <span>{switchLoading ? "Switching..." : "Switch to Admin Session"}</span>
              </button>
            )}
          </div>
        )}

        {/* Quick Links Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            href="/orders"
            className="bg-surface-container-lowest rounded-2xl p-5 shadow-[0_4px_0_#e6eeff] hover:shadow-[0_6px_0_#c3e8ff] transition-all border border-surface-container flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-primary-fixed text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                <Icon name="inventory_2" size={22} />
              </div>
              <div>
                <h4 className="font-headline-sm text-sm sm:text-base font-bold text-on-surface">
                  My Orders
                </h4>
                <p className="font-body-sm text-xs text-on-surface-variant">
                  Track deliveries, invoices, and re-order products
                </p>
              </div>
            </div>
            <Icon name="chevron_right" size={20} className="text-outline group-hover:text-primary transition-colors" />
          </Link>

          <Link
            href="/account/child"
            className="bg-surface-container-lowest rounded-2xl p-5 shadow-[0_4px_0_#e6eeff] hover:shadow-[0_6px_0_#ffdadc] transition-all border border-surface-container flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-secondary-fixed text-secondary flex items-center justify-center group-hover:scale-105 transition-transform">
                <Icon name="family_restroom" size={22} />
              </div>
              <div>
                <h4 className="font-headline-sm text-sm sm:text-base font-bold text-on-surface">
                  Child Profile & Sizing
                </h4>
                <p className="font-body-sm text-xs text-on-surface-variant">
                  Age milestones, growth tracking, and size auto-progression
                </p>
              </div>
            </div>
            <Icon name="chevron_right" size={20} className="text-outline group-hover:text-secondary transition-colors" />
          </Link>

          <Link
            href="/wishlist"
            className="bg-surface-container-lowest rounded-2xl p-5 shadow-[0_4px_0_#e6eeff] hover:shadow-[0_6px_0_#ffdea0] transition-all border border-surface-container flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-tertiary-fixed text-tertiary flex items-center justify-center group-hover:scale-105 transition-transform">
                <Icon name="favorite" size={22} />
              </div>
              <div>
                <h4 className="font-headline-sm text-sm sm:text-base font-bold text-on-surface">
                  Saved Wishlist
                </h4>
                <p className="font-body-sm text-xs text-on-surface-variant">
                  Favorites saved for birthdays, milestones, and price drops
                </p>
              </div>
            </div>
            <Icon name="chevron_right" size={20} className="text-outline group-hover:text-tertiary transition-colors" />
          </Link>

          <Link
            href="/cart"
            className="bg-surface-container-lowest rounded-2xl p-5 shadow-[0_4px_0_#e6eeff] hover:shadow-[0_6px_0_#c3e8ff] transition-all border border-surface-container flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-primary text-white flex items-center justify-center group-hover:scale-105 transition-transform">
                <Icon name="shopping_bag" size={22} />
              </div>
              <div>
                <h4 className="font-headline-sm text-sm sm:text-base font-bold text-on-surface">
                  Shopping Cart
                </h4>
                <p className="font-body-sm text-xs text-on-surface-variant">
                  Review bargained items and proceed to secure checkout
                </p>
              </div>
            </div>
            <Icon name="chevron_right" size={20} className="text-outline group-hover:text-primary transition-colors" />
          </Link>
        </div>

        {/* If Admin, show link to Admin Dashboard */}
        {isAdmin && (
          <div className="bg-surface-container-lowest rounded-2xl p-6 border-2 border-primary/20 shadow-[0_4px_0_#c3e8ff] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center">
                <Icon name="dashboard" size={20} />
              </div>
              <div>
                <h4 className="font-headline-sm text-sm sm:text-base font-bold text-on-surface">
                  Administrator Management Console
                </h4>
                <p className="font-body-sm text-xs text-on-surface-variant">
                  Access store performance, product catalog, orders, and coupons
                </p>
              </div>
            </div>
            <Link
              href="/admin"
              className="px-5 py-2 rounded-full bg-primary text-white font-label-md text-xs font-bold shadow-[0_3px_0_#004965] hover:brightness-105"
            >
              Open Dashboard
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
