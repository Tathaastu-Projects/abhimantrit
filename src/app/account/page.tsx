"use client";

import Link from "next/link";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getMe, getMyOrders, loginCustomer, registerCustomer } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { formatINR } from "@/lib/format";
import { PhoneOtpAuth } from "@/components/auth/PhoneOtpAuth";
import { isFirebaseConfigured } from "@/lib/firebase";

const field =
  "w-full rounded-lg border border-forest/20 bg-[#fffdf8] px-4 py-3.5 text-[15px] text-ink outline-none transition placeholder:text-ink-soft/70 focus:border-forest/45 focus:bg-white";

function safeNextPath(raw: string | null) {
  if (!raw) return "";
  const value = raw.trim();
  if (!value.startsWith("/") || value.startsWith("//")) return "";
  return value;
}

function AccountPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get("next"));
  const { token, customer, setSession, clearSession } = useAuthStore();
  const [mode, setMode] = useState<"otp" | "login" | "register">(
    isFirebaseConfigured() ? "otp" : "login",
  );
  const [error, setError] = useState("");
  const [phoneDigits, setPhoneDigits] = useState("");
  const [orders, setOrders] = useState<unknown[]>([]);
  const [mounted, setMounted] = useState(false);

  function onlyPhoneDigits(value: string) {
    return value.replace(/\D/g, "").slice(0, 10);
  }

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        const me = await getMe(token);
        setSession(token, me.data);
        if (nextPath) {
          router.replace(nextPath);
          return;
        }
        const o = await getMyOrders(token);
        setOrders(o.data || []);
      } catch {
        clearSession();
      }
    })();
  }, [token, setSession, clearSession, nextPath, router]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);
    try {
      if (mode === "login") {
        const phone = onlyPhoneDigits(phoneDigits);
        const email = String(fd.get("email") || "").trim();
        const password = String(fd.get("password") || "");
        if (!phone && !email) {
          setError("Enter mobile number or email");
          return;
        }
        if (phone && phone.length !== 10) {
          setError("Enter a valid 10-digit mobile number");
          return;
        }
        const res = await loginCustomer({
          phone: phone || undefined,
          email: email || undefined,
          password,
        });
        setSession(res.data.token, res.data.customer);
        if (nextPath) {
          router.replace(nextPath);
          return;
        }
      } else if (mode === "register") {
        const phone = onlyPhoneDigits(phoneDigits);
        if (phone.length !== 10) {
          setError("Enter a valid 10-digit mobile number");
          return;
        }
        const res = await registerCustomer({
          name: String(fd.get("name") || ""),
          phone,
          email: String(fd.get("email") || "").trim() || undefined,
          password: String(fd.get("password") || ""),
        });
        setSession(res.data.token, res.data.customer);
        if (nextPath) {
          router.replace(nextPath);
          return;
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Auth failed");
    }
  }

  if (!mounted) {
    return (
      <div className="container-pad py-16">
        <div className="skeleton mx-auto h-48 max-w-md" />
      </div>
    );
  }

  if (customer && token) {
    return (
      <div className="container-pad max-w-3xl py-12">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl">Hello, {customer.name}</h1>
            <p className="mt-2 text-ink-soft">{customer.email}</p>
            {customer.phone ? <p className="mt-1 text-sm text-ink-soft">{customer.phone}</p> : null}
          </div>
          <button type="button" className="btn btn-ghost" onClick={() => clearSession()}>
            Log out
          </button>
        </div>

        <section className="mt-10">
          <h2 className="font-display text-2xl">Your orders</h2>
          {!orders.length ? (
            <p className="mt-3 text-sm text-ink-soft">
              No orders yet.{" "}
              <Link href="/shop" className="text-temple">
                Browse the shop
              </Link>
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {orders.map((raw) => {
                const o = raw as {
                  _id: string;
                  orderNumber: string;
                  status: string;
                  paymentStatus?: string;
                  pricing?: { total?: number };
                  createdAt?: string;
                };
                return (
                  <li
                    key={o._id}
                    className="rounded-2xl border border-[var(--border)] bg-white/50 px-4 py-3 text-sm"
                  >
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="font-semibold">{o.orderNumber}</span>
                      <span className="text-ink-soft capitalize">{o.status}</span>
                    </div>
                    <p className="mt-1 text-ink-soft">
                      {o.pricing?.total != null ? formatINR(o.pricing.total) : ""} ·{" "}
                      {o.paymentStatus || "pending"}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/wishlist" className="btn btn-ghost">
            Wishlist
          </Link>
          <Link href="/track-order" className="btn btn-ghost">
            Track order
          </Link>
          <Link href="/account/faqs" className="btn btn-ghost">
            FAQs
          </Link>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: "otp" | "login" | "register"; label: string; show?: boolean }> = [
    { id: "otp", label: "OTP", show: isFirebaseConfigured() },
    { id: "login", label: "Password", show: true },
    { id: "register", label: "Register", show: true },
  ];

  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 55% at 50% 0%, rgba(201,162,39,0.14), transparent 55%), radial-gradient(ellipse 50% 40% at 85% 30%, rgba(15,61,46,0.08), transparent 50%), linear-gradient(180deg, #f7f2e8 0%, #efe8da 100%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brass/50 to-transparent"
      />

      <div className="container-pad relative py-8 sm:py-10">
        {/* container-pad forces max-width:none — keep auth column narrow via inner wrap */}
        <div className="mx-auto flex w-full max-w-[24rem] flex-col">
          <h1 className="font-display text-center text-[2.35rem] leading-[1.1] text-forest sm:text-[2.75rem]">
            {mode === "otp" ? "Welcome back" : mode === "login" ? "Sign in" : "Join us"}
          </h1>
          <p className="mt-3 text-center text-[15px] leading-relaxed text-ink-soft">
            {nextPath === "/checkout"
              ? "Sign in to continue to checkout."
              : mode === "otp"
                ? "Sign in with mobile OTP. Email is optional."
                : mode === "login"
                  ? "Sign in with mobile or email and your password."
                  : "Create an account with mobile and password. Email is optional."}
          </p>

          <div
            role="tablist"
            aria-label="Sign in method"
            className="mt-8 flex w-full items-end justify-center gap-6 border-b border-forest/15"
          >
            {tabs
              .filter((t) => t.show)
              .map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setMode(tab.id);
                      setError("");
                      setPhoneDigits("");
                    }}
                    className={[
                      "relative -mb-px pb-3 text-[13px] tracking-[0.08em] uppercase transition",
                      active
                        ? "font-semibold text-forest"
                        : "font-medium text-ink-soft hover:text-forest",
                    ].join(" ")}
                  >
                    {tab.label}
                    <span
                      className={[
                        "absolute inset-x-0 bottom-0 h-[2px] origin-center transition",
                        active ? "scale-x-100 bg-brass" : "scale-x-0 bg-transparent",
                      ].join(" ")}
                    />
                  </button>
                );
              })}
          </div>

          <div className="mt-8 w-full">
            {mode === "otp" ? (
              <PhoneOtpAuth nextPath={nextPath || undefined} />
            ) : (
              <form onSubmit={onSubmit} className="space-y-4">
                {mode === "register" ? (
                  <label className="block space-y-1.5">
                    <span className="text-[12px] font-medium tracking-wide text-ink-soft">
                      Full name
                    </span>
                    <input name="name" required placeholder="Your name" className={field} />
                  </label>
                ) : null}

                <label className="block space-y-1.5">
                  <span className="text-[12px] font-medium tracking-wide text-ink-soft">
                    Mobile number {mode === "login" ? "(or email below)" : ""}
                  </span>
                  <div className="flex overflow-hidden rounded-lg border border-forest/20 bg-[#fffdf8] transition focus-within:border-forest/45 focus-within:bg-white">
                    <span className="inline-flex items-center border-r border-forest/15 bg-forest/[0.04] px-3.5 text-[15px] font-medium text-forest">
                      +91
                    </span>
                    <input
                      name="phone"
                      value={phoneDigits}
                      onChange={(e) => setPhoneDigits(onlyPhoneDigits(e.target.value))}
                      onPaste={(e) => {
                        e.preventDefault();
                        setPhoneDigits(onlyPhoneDigits(e.clipboardData.getData("text")));
                      }}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={10}
                      required={mode === "register"}
                      placeholder="10-digit number"
                      className="w-full bg-transparent px-4 py-3.5 text-[15px] text-ink outline-none placeholder:text-ink-soft/70"
                      autoComplete="tel-national"
                    />
                  </div>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-[12px] font-medium tracking-wide text-ink-soft">
                    Email{" "}
                    <span className="font-normal opacity-70">
                      {mode === "login" ? "(optional if mobile entered)" : "(optional)"}
                    </span>
                  </span>
                  <input
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    className={field}
                    autoComplete="email"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-[12px] font-medium tracking-wide text-ink-soft">Password</span>
                  <input
                    name="password"
                    type="password"
                    required
                    minLength={6}
                    placeholder="Minimum 6 characters"
                    className={field}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                  />
                </label>
                <button
                  type="submit"
                  className="mt-2 flex w-full items-center justify-center rounded-lg bg-forest px-4 py-3.5 text-[13px] font-semibold tracking-[0.14em] text-white uppercase transition hover:bg-forest-deep"
                >
                  {mode === "login" ? "Sign in" : "Create account"}
                </button>
                {error ? <p className="text-sm leading-relaxed text-sale">{error}</p> : null}
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="container-pad py-16">
          <div className="skeleton mx-auto h-48 max-w-md" />
        </div>
      }
    >
      <AccountPageInner />
    </Suspense>
  );
}
