"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import Icon from "@/components/Icon";

export default function AdminHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [switching, setSwitching] = useState(false);

  const handleSwitchToCustomer = async () => {
    setSwitching(true);
    try {
      await api.login("parent@skyb.com", "Parent@123");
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

  const navItems = [
    { label: "Dashboard", href: "/admin/dashboard", icon: "dashboard" },
    { label: "Products", href: "/admin/products", icon: "inventory_2" },
    { label: "Orders", href: "/admin/orders", icon: "local_shipping" },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-surface-container-lowest/95 backdrop-blur border-b border-surface-container shadow-[0_2px_8px_rgba(0,102,138,0.06)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand & Badge */}
        <div className="flex items-center gap-6">
          <Link href="/admin/dashboard" className="flex items-center gap-2">
            <span className="font-headline-lg text-2xl font-bold tracking-tight text-primary">
              sky<span className="text-[#fe7488]">B</span>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-primary font-label-sm text-[10px] font-extrabold uppercase tracking-wider">
              Admin
            </span>
          </Link>

          {/* Nav Links */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const active = pathname === item.href || pathname?.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-label-md text-xs font-bold transition-all ${
                    active
                      ? "bg-primary text-white shadow-[0_2px_0_#004965]"
                      : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                  }`}
                >
                  <Icon name={item.icon} size={16} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Actions: View Store, Switch Role, Logout */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container font-label-md text-xs font-bold transition-colors"
          >
            <Icon name="storefront" size={16} />
            <span>View Store</span>
          </Link>

          {/* Quick Demo Switch to Customer Button */}
          <button
            type="button"
            disabled={switching}
            onClick={handleSwitchToCustomer}
            title="Switch to Customer session (Priya Sharma)"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#00668a] text-white font-label-md text-xs font-bold shadow-[0_3px_0_#004965] hover:brightness-105 active:translate-y-0.5 transition-all cursor-pointer"
          >
            <Icon name="swap_horiz" size={15} />
            <span className="hidden sm:inline">
              {switching ? "Switching..." : "Switch to Customer"}
            </span>
            <span className="sm:hidden">Customer</span>
          </button>

          {/* Prominent Logout Button */}
          <button
            type="button"
            onClick={handleLogout}
            title="Log out of Admin session"
            className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#fe7488] text-white font-label-md text-xs font-bold shadow-[0_3px_0_#730425] hover:brightness-105 active:translate-y-0.5 transition-all cursor-pointer"
          >
            <Icon name="logout" size={15} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
