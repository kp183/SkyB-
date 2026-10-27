"use client";

import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import Icon from "@/components/Icon";

export default function LoginPage() {
  const [email, setEmail] = useState("parent@skyb.com");
  const [password, setPassword] = useState("Parent@123");
  const [loading, setLoading] = useState(false);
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setError(null);
    try {
      await api.login(email.trim(), password);
      const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
      const nextParam = params?.get("next");
      const target = nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";
      window.location.href = target;
    } catch (err: any) {
      console.error("Login catch error:", err);
      setError(err.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-2xl bg-surface-container-lowest p-6 sm:p-8 shadow-[0_8px_0_#c4e7ff] space-y-6 border border-surface-container-high">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-container text-on-primary shadow-[0_3px_0_#00668a]">
            <Icon name="lock" size={26} />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-on-surface">
            Sign In to skyB
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant">
            Sign in to view your loot cart, orders, and bargained deals
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-error-container p-3 text-on-error-container text-xs sm:text-sm text-center shadow-[0_2px_0_#ffdad6] flex items-center justify-center gap-2">
            <Icon name="error" size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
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
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: "" });
                }}
                required
                className={`w-full h-12 rounded-full border pl-11 pr-4 text-xs sm:text-sm text-on-surface focus:outline-none bg-surface-container-low ${
                  fieldErrors.password
                    ? "border-secondary bg-secondary-fixed/20"
                    : "border-surface-container-high focus:border-primary shadow-[0_2px_0_#bdc8d1]"
                }`}
              />
              <span className="absolute left-3.5 text-on-surface-variant pointer-events-none flex items-center">
                <Icon name="key" size={18} />
              </span>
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
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-full bg-primary text-on-primary py-3 px-4 font-bold text-sm sm:text-base shadow-[0_4px_0_#004965] hover:bg-on-primary-container active:translate-y-[2px] active:shadow-[0_1px_0_#004965] transition-all cursor-pointer whitespace-nowrap"
          >
            <span>{loading ? "Signing in..." : "Sign In to Playground"}</span>
            <Icon name="arrow_forward" size={18} className="shrink-0" />
          </button>
        </form>

        <div className="rounded-xl bg-surface-container-low p-3 sm:p-4 text-[12px] text-on-surface-variant space-y-1.5 border border-surface-container-high shadow-[0_2px_0_#bdc8d1]">
          <p className="font-bold text-on-surface flex items-center gap-1.5">
            <Icon name="badge" size={16} className="text-primary shrink-0" />
            Demo Evaluation Credentials:
          </p>
          <p>
            Customer: <code className="text-primary font-bold">parent@skyb.com</code> /{" "}
            <code className="text-primary font-bold">Parent@123</code>
          </p>
          <p>
            Admin: <code className="text-secondary font-bold">admin@skyb.com</code> /{" "}
            <code className="text-secondary font-bold">Admin@123</code>
          </p>
        </div>

        <p className="text-center text-xs sm:text-sm text-on-surface-variant">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="font-bold text-secondary hover:underline">
            Create explorer account
          </Link>
        </p>
      </div>
    </div>
  );
}
