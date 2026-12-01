"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import Icon from "@/components/Icon";
import { Eye, EyeOff } from "lucide-react";

const SHOW_DEMO_SWITCHER = process.env.NEXT_PUBLIC_DEMO_SWITCHER === "1";
const DEMO_CUSTOMER_EMAIL = process.env.NEXT_PUBLIC_DEMO_CUSTOMER_EMAIL || "";
const DEMO_CUSTOMER_PASSWORD = process.env.NEXT_PUBLIC_DEMO_CUSTOMER_PASSWORD || "";
const DEMO_ADMIN_EMAIL = process.env.NEXT_PUBLIC_DEMO_ADMIN_EMAIL || "";
const DEMO_ADMIN_PASSWORD = process.env.NEXT_PUBLIC_DEMO_ADMIN_PASSWORD || "";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState<"customer" | "admin" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ [key: string]: string }>({});

  const validate = () => {
    const errs: { [key: string]: string } = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      errs.email = "Please enter a valid email address.";
    }
    if (!password) {
      errs.password = "Password is required.";
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const getTargetUrl = (defaultUrl = "/") => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const nextParam = params.get("next");
      if (nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")) {
        return nextParam;
      }
    }
    return defaultUrl;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setError(null);
    try {
      await api.login(email.trim(), password);
      const target = getTargetUrl("/");
      window.location.href = target;
    } catch (err: any) {
      console.error("Login catch error:", err);
      setError(err.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  // Quick Demo Login: One-Click Customer Login (env-gated)
  const handleQuickCustomerLogin = async () => {
    if (!DEMO_CUSTOMER_EMAIL || !DEMO_CUSTOMER_PASSWORD) {
      setError("Demo customer credentials are not configured in environment variables.");
      return;
    }
    setDemoLoading("customer");
    setError(null);
    try {
      await api.login(DEMO_CUSTOMER_EMAIL, DEMO_CUSTOMER_PASSWORD);
      const target = getTargetUrl("/");
      window.location.href = target;
    } catch (err: any) {
      console.error("Quick customer login error:", err);
      setError("Customer demo login failed: " + (err.message || "Unknown error"));
    } finally {
      setDemoLoading(null);
    }
  };

  // Quick Demo Login: One-Click Admin Login (env-gated)
  const handleQuickAdminLogin = async () => {
    if (!DEMO_ADMIN_EMAIL || !DEMO_ADMIN_PASSWORD) {
      setError("Demo admin credentials are not configured in environment variables.");
      return;
    }
    setDemoLoading("admin");
    setError(null);
    try {
      await api.login(DEMO_ADMIN_EMAIL, DEMO_ADMIN_PASSWORD);
      window.location.href = "/admin";
    } catch (err: any) {
      console.error("Quick admin login error:", err);
      setError("Admin demo login failed: " + (err.message || "Unknown error"));
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 pt-36">
      <div className="rounded-3xl bg-surface-container-lowest p-6 sm:p-8 shadow-[0_8px_0_#c4e7ff] space-y-6 border border-surface-container">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#00668a] text-white shadow-[0_4px_0_#004965]">
            <Icon name="person" size={28} className="text-white" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Sign In to sky<span className="text-[#fe7488]">B</span>
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant font-body-sm">
            Sign in to access your bargained deals, cart, and child growth profile
          </p>
        </div>

        {/* Error banner */}
        {error && (
          <div className="rounded-xl bg-error-container p-3 text-on-error-container text-xs sm:text-sm text-center shadow-[0_2px_0_#ffdad6] flex items-center justify-center gap-2">
            <Icon name="error" size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Quick Demo Role Switcher (only rendered when NEXT_PUBLIC_DEMO_SWITCHER=1) */}
        {SHOW_DEMO_SWITCHER && (
          <div className="rounded-2xl bg-surface-container-low p-4 space-y-3 border border-surface-container shadow-[0_3px_0_#dee8ff]">
            <div className="flex items-center justify-between">
              <span className="font-label-sm text-[12px] uppercase tracking-wider text-primary font-extrabold flex items-center gap-1.5">
                <Icon name="badge" size={16} className="text-primary" />
                Quick Demo Login (One-Click)
              </span>
              <span className="text-[10px] text-outline font-semibold">Faculty / Testing</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                id="demo-customer-login-btn"
                onClick={handleQuickCustomerLogin}
                disabled={loading || demoLoading !== null}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-full bg-[#00668a] text-white font-label-md text-xs font-bold shadow-[0_4px_0_#004965] active:translate-y-[2px] active:shadow-[0_2px_0_#004965] hover:brightness-105 transition-all cursor-pointer text-center"
              >
                <Icon name="family_restroom" size={16} className="text-white shrink-0" />
                <span>{demoLoading === "customer" ? "Logging in..." : "Priya Sharma (Customer)"}</span>
              </button>

              <button
                type="button"
                id="demo-admin-login-btn"
                onClick={handleQuickAdminLogin}
                disabled={loading || demoLoading !== null}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-full bg-[#e1a800] text-white font-label-md text-xs font-bold shadow-[0_5px_0_#795900] active:translate-y-[2px] active:shadow-[0_3px_0_#795900] hover:brightness-105 transition-all cursor-pointer text-center"
              >
                <Icon name="admin_panel_settings" size={16} className="text-white shrink-0" />
                <span>{demoLoading === "admin" ? "Logging in..." : "Store Admin (/admin)"}</span>
              </button>
            </div>
          </div>
        )}

        {/* Standard Email + Password Form */}
        <form onSubmit={handleLogin} className="space-y-4 pt-1">
          <div>
            <label className="block text-xs sm:text-sm text-on-surface mb-1 font-bold">
              Email Address
            </label>
            <div className="relative flex items-center">
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: "" });
                }}
                required
                className={`w-full h-12 rounded-full border pl-11 pr-4 text-xs sm:text-sm text-on-surface focus:outline-none bg-surface-container-low ${
                  fieldErrors.email
                    ? "border-secondary bg-secondary-fixed/20"
                    : "border-surface-container-high focus:border-primary shadow-[0_2px_0_#bdc8d1]"
                }`}
                placeholder="name@example.com"
              />
              <span className="absolute left-3.5 text-on-surface-variant pointer-events-none flex items-center">
                <Icon name="mail" size={18} />
              </span>
            </div>
            {fieldErrors.email && (
              <p className="mt-1 text-[11px] font-bold text-secondary">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs sm:text-sm text-on-surface mb-1 font-bold">
              Password
            </label>
            <div className="relative flex items-center">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: "" });
                }}
                required
                className={`w-full h-12 rounded-full border pl-11 pr-11 text-xs sm:text-sm text-on-surface focus:outline-none bg-surface-container-low ${
                  fieldErrors.password
                    ? "border-secondary bg-secondary-fixed/20"
                    : "border-surface-container-high focus:border-primary shadow-[0_2px_0_#bdc8d1]"
                }`}
                placeholder="••••••••"
              />
              <span className="absolute left-3.5 text-on-surface-variant pointer-events-none flex items-center">
                <Icon name="key" size={18} />
              </span>
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                tabIndex={-1}
                className="absolute right-3.5 text-on-surface-variant hover:text-[#00668a] flex items-center justify-center p-1 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-[11px] font-bold text-secondary">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button
            id="login-submit-btn"
            type="submit"
            disabled={loading || demoLoading !== null}
            className="w-full flex items-center justify-center gap-2 rounded-full bg-[#fe7488] text-white py-3 px-4 font-bold text-sm sm:text-base shadow-[0_5px_0_#730425] hover:brightness-105 active:translate-y-[2px] active:shadow-[0_3px_0_#730425] transition-all cursor-pointer whitespace-nowrap"
          >
            <span>{loading ? "Signing in..." : "Sign In to skyB"}</span>
            <Icon name="arrow_forward" size={18} className="shrink-0 text-white" />
          </button>
        </form>

        {/* Footer info */}
        <p className="text-center text-xs sm:text-sm text-on-surface-variant">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="font-bold text-[#00668a] hover:underline">
            Create parent account
          </Link>
        </p>
      </div>
    </div>
  );
}
