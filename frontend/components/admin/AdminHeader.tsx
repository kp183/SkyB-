"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { api, getCurrentStoredUser, getToken } from "@/lib/api";
import Icon from "@/components/Icon";

const SHOW_DEMO_SWITCHER = process.env.NEXT_PUBLIC_DEMO_SWITCHER === "1";
const DEMO_CUSTOMER_EMAIL = process.env.NEXT_PUBLIC_DEMO_CUSTOMER_EMAIL || "";
const DEMO_CUSTOMER_PASSWORD = process.env.NEXT_PUBLIC_DEMO_CUSTOMER_PASSWORD || "";

export default function AdminHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [switching, setSwitching] = useState(false);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const token = getToken();
    const user = getCurrentStoredUser();
    if (!token || !user || user.role !== "admin") {
      router.replace("/login?next=/admin");
      return;
    }
    setAuthorized(true);
  }, [router]);

  const handleSwitchToCustomer = async () => {
    if (!DEMO_CUSTOMER_EMAIL || !DEMO_CUSTOMER_PASSWORD) {
      alert("Demo customer credentials are not configured.");
      return;
    }
    setSwitching(true);
    try {
      await api.login(DEMO_CUSTOMER_EMAIL, DEMO_CUSTOMER_PASSWORD);
      window.location.href = "/";
    } catch (err: any) {
      alert("Failed to switch: " + (err.message || "Unknown error"));
    } finally {
      setSwitching(false);
    }
  };

  const handleLogout = () => {
    api.logout();
    window.location.href = "/login";
  };

  if (!authorized) {
    return null;
  }

  const navItems = [
    { label: "Dashboard", href: "/admin/dashboard", icon: "dashboard" },
    { label: "Products", href: "/admin/products", icon: "inventory" },
    { label: "Orders", href: "/admin/orders", icon: "local_shipping" },
    { label: "Coupons", href: "/admin/coupons", icon: "confirmation_number" },
  ];

  return (
    <>
      {/* Stitch Desktop Left Sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-full w-64 bg-surface-container-low z-50 flex-col justify-between py-6 px-4 shadow-[4px_0_16px_rgba(0,102,138,0.04)] border-r border-surface-container">
        <div className="flex flex-col gap-6">
          <Link href="/admin/dashboard" className="flex items-center gap-1.5 px-2">
            <span className="font-headline-lg text-3xl font-bold tracking-tight text-primary">
              sky<span className="text-[#fe7488]">B</span>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-[10px] font-extrabold uppercase ml-1">
              Admin
            </span>
          </Link>

          <nav className="flex flex-col gap-1.5" aria-label="Admin Sidebar">
            {navItems.map((item) => {
              const active = pathname === item.href || pathname?.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl transition-all ${
                    active
                      ? "bg-[#00668a] text-white font-bold shadow-[0_3px_0_#004965]"
                      : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface font-semibold"
                  }`}
                >
                  <Icon name={item.icon} size={20} />
                  <span className="font-label-md text-sm">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Admin User Card + Role Switcher */}
        <div className="space-y-2.5">
          {SHOW_DEMO_SWITCHER && (
            <button
              type="button"
              disabled={switching}
              onClick={handleSwitchToCustomer}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-[#00668a] text-white font-label-md text-xs font-bold shadow-[0_3px_0_#004965] hover:brightness-105 active:translate-y-0.5 transition-all cursor-pointer"
            >
              <Icon name="swap_horiz" size={16} />
              <span>{switching ? "Switching..." : "Switch to Customer"}</span>
            </button>
          )}

          <div className="p-2.5 rounded-2xl bg-surface-container flex items-center justify-between shadow-[0_3px_0_#d5e3fc]">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#00668a] flex items-center justify-center text-white shrink-0">
                <Icon name="person" size={18} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-label-sm text-xs font-bold text-on-surface leading-tight truncate">
                  Admin User
                </span>
                <span className="font-body-sm text-[11px] text-outline leading-none">
                  Store Manager
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Log out"
              aria-label="Logout"
              className="text-[#fe7488] hover:bg-secondary-fixed p-1.5 rounded-full transition-colors cursor-pointer"
            >
              <Icon name="logout" size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Top Console Header Bar */}
      <header className="sticky top-0 z-40 w-full bg-surface-container-lowest/95 backdrop-blur-md border-b border-surface-container shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/admin/dashboard" className="lg:hidden flex items-center gap-1.5">
              <span className="font-headline-lg text-2xl font-bold tracking-tight text-primary">
                sky<span className="text-[#fe7488]">B</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-primary font-label-sm text-[10px] font-extrabold uppercase">
                Admin
              </span>
            </Link>

            <div className="hidden sm:flex items-center gap-1.5 font-label-md text-xs text-on-surface-variant">
              <span className="text-outline">skyB Admin</span>
              <Icon name="chevron_right" size={16} className="text-outline" />
              <span className="text-primary font-bold">Management Console</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container font-label-md text-xs font-bold transition-colors"
            >
              <Icon name="storefront" size={16} />
              <span className="hidden sm:inline">View Store</span>
            </Link>

            {SHOW_DEMO_SWITCHER && (
              <button
                type="button"
                disabled={switching}
                onClick={handleSwitchToCustomer}
                className="lg:hidden flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#00668a] text-white font-label-md text-xs font-bold shadow-[0_3px_0_#004965] cursor-pointer"
              >
                <Icon name="swap_horiz" size={15} />
                <span>Customer</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#fe7488] text-white font-label-md text-xs font-bold shadow-[0_3px_0_#730425] hover:brightness-105 active:translate-y-0.5 transition-all cursor-pointer"
            >
              <Icon name="logout" size={15} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Mobile Nav Strip */}
        <nav className="lg:hidden flex items-center gap-1.5 px-4 pb-2.5 overflow-x-auto">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname?.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap ${
                  active
                    ? "bg-[#00668a] text-white shadow-[0_2px_0_#004965]"
                    : "bg-surface-container-low text-on-surface-variant"
                }`}
              >
                <Icon name={item.icon} size={14} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </header>
    </>
  );
}
