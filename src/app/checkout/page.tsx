"use client";

import { FormEvent, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/lib/cart-store";
import { useAuthStore } from "@/lib/auth-store";
import {
  cancelUnpaidOrder,
  createStoreOrder,
  getWalletBalance,
  initiateEasebuzzPayment,
  validateCoupon,
} from "@/lib/api";
import { catalogContentId, stashPurchaseItems, stashPurchaseValue } from "@/lib/analytics";
import { BUSINESS } from "@/lib/business";
import { formatINR, resolveImageUrl } from "@/lib/format";
import { checkoutLoginHref } from "@/lib/requireCheckoutLogin";
import Link from "next/link";
import type { CouponValidation } from "@/types/product";

const COD_MAX = BUSINESS.codMaxAmount;

const inputClass =
  "w-full rounded-lg border border-[#e6e1d8] bg-white py-3 pl-10 pr-3 text-sm text-ink outline-none transition placeholder:text-[#9a948a] focus:border-forest";
const plainClass =
  "w-full rounded-lg border border-[#e6e1d8] bg-white px-3 py-3 text-sm text-ink outline-none transition placeholder:text-[#9a948a] focus:border-forest";

export default function CheckoutPage() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const clear = useCartStore((s) => s.clear);
  const subtotalFn = useCartStore((s) => s.subtotal);
  const customer = useAuthStore((s) => s.customer);
  const token = useAuthStore((s) => s.token);
  const [mounted, setMounted] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "online" | "wallet">("online");
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<CouponValidation | null>(null);
  const [couponMsg, setCouponMsg] = useState("");
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [walletLoading, setWalletLoading] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const finish = () => setAuthReady(true);
    const persistApi = useAuthStore.persist;
    if (persistApi?.hasHydrated?.()) {
      finish();
      return;
    }
    const unsub = persistApi?.onFinishHydration?.(finish);
    // Fallback if persist API is unavailable
    const t = window.setTimeout(finish, 50);
    return () => {
      window.clearTimeout(t);
      if (typeof unsub === "function") unsub();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!token || !customer) {
        setWalletBalance(null);
        return;
      }
      setWalletLoading(true);
      try {
        const res = await getWalletBalance({ token });
        if (!cancelled) {
          setWalletBalance(
            typeof res.data?.availableBalance === "number"
              ? res.data.availableBalance
              : null,
          );
        }
      } catch {
        if (!cancelled) setWalletBalance(null);
      } finally {
        if (!cancelled) setWalletLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, customer]);

  const subtotal = mounted ? subtotalFn() : 0;
  const discount = coupon?.discount || 0;
  const total = Math.max(0, subtotal - discount);
  const codAllowed = total <= COD_MAX;
  const walletEnough =
    walletBalance != null && Number.isFinite(walletBalance) && walletBalance + 1e-9 >= total;
  const walletAllowed = Boolean(token && customer && walletEnough);

  useEffect(() => {
    if (!codAllowed && paymentMethod === "cod") {
      setPaymentMethod("online");
    }
  }, [codAllowed, paymentMethod]);

  useEffect(() => {
    if (paymentMethod === "wallet" && !walletAllowed) {
      setPaymentMethod("online");
    }
  }, [paymentMethod, walletAllowed]);

  if (!mounted || !authReady) {
    return (
      <div className="container-pad py-16">
        <div className="skeleton h-48 w-full" />
      </div>
    );
  }


  if (!items.length) {
    return (
      <div className="container-pad py-20 text-center">
        <h1 className="font-display text-4xl">Nothing to checkout</h1>
        <Link href="/shop" className="btn btn-primary mt-8">
          Browse products
        </Link>
      </div>
    );
  }

  async function applyCoupon() {
    const code = couponInput.trim();
    // Coupon is optional — empty field just clears any previous coupon.
    if (!code) {
      setCoupon(null);
      setCouponMsg("");
      return;
    }
    setCouponMsg("");
    try {
      const res = await validateCoupon(code, subtotal);
      setCoupon(res.data);
      setCouponMsg(res.data.description || "Coupon applied");
    } catch (err) {
      setCoupon(null);
      setCouponMsg(err instanceof Error ? err.message : "Invalid coupon code");
    }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return; // prevent double-click → duplicate initiate / 502
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    let createdOrderId: string | null = null;
    let paymentToken = "";
    let phoneDigits = "";
    try {
      if (paymentMethod === "cod" && total > COD_MAX) {
        throw new Error(
          `Cash on Delivery is available only for orders up to ${formatINR(COD_MAX)}. Please pay online.`,
        );
      }
      if (paymentMethod === "wallet") {
        if (!token || !customer) {
          throw new Error("Please sign in to pay with wallet.");
        }
        if (!walletEnough) {
          throw new Error(
            walletBalance == null
              ? "Could not load wallet balance. Please try again or pay online."
              : `Insufficient wallet balance (${formatINR(walletBalance)}). Recharge wallet or pay online.`,
          );
        }
      }
      phoneDigits = String(fd.get("phone") || customer?.phone || "").replace(/\D/g, "").slice(-10);
      if (phoneDigits.length !== 10) {
        throw new Error("Enter a valid 10-digit mobile number");
      }
      // Email is optional (guest checkout); validate only when something is entered
      const email = String(fd.get("email") || "").trim().toLowerCase();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error("Enter a valid email address or leave it empty");
      }
      const pincode = String(fd.get("pincode") || "").replace(/\D/g, "");
      if (pincode.length !== 6) {
        throw new Error("Enter a valid 6-digit pincode");
      }

      const res = await createStoreOrder(
        {
          customer: {
            name: String(fd.get("name") || customer?.name || "").trim(),
            ...(email ? { email } : {}),
            phone: phoneDigits,
          },
          shippingAddress: {
            line1: String(fd.get("line1") || "").trim(),
            line2: String(fd.get("line2") || "").trim(),
            landmark: String(fd.get("landmark") || "").trim(),
            city: String(fd.get("city") || "").trim(),
            state: String(fd.get("state") || "").trim(),
            pincode,
            country: "India",
          },
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId || null,
            quantity: i.qty,
          })),
          paymentMethod:
            paymentMethod === "cod" && total > COD_MAX ? "online" : paymentMethod,
          // Only send when a valid coupon was applied (never required)
          ...(coupon?.code ? { couponCode: coupon.code } : {}),
          notes: String(fd.get("notes") || ""),
        },
        // Guests have no token — wallet requires login (token). COD/online can be guest.
        token ? { token } : undefined,
      );

      const order = res.data;
      createdOrderId = order.id;
      paymentToken = order.paymentToken || "";
      // So success page can fire purchase with a real value (GA4 / Ads / Meta)
      stashPurchaseValue(total);
      stashPurchaseItems(
        items.map((item) => ({
          item_id: catalogContentId(item) || item.productId,
          item_name: item.title,
          price: item.unitSalePrice,
          quantity: item.qty,
          item_variant: item.variantLabel || undefined,
        })),
      );

      if (paymentMethod === "online") {
        if (!paymentToken) {
          throw new Error("Payment token missing. Please try checkout again.");
        }
        const pay = await initiateEasebuzzPayment(order.id, paymentToken, phoneDigits);
        const paymentUrl = pay?.data?.paymentUrl;
        if (!paymentUrl) {
          throw new Error("Payment link was not created. Please try again.");
        }
        // Only clear cart after we have a real Easebuzz redirect URL
        clear();
        window.location.assign(paymentUrl);
        return;
      }

      // COD or wallet (already paid on server) → success
      clear();
      router.push(`/order/success?orderNumber=${encodeURIComponent(order.orderNumber || "")}`);
    } catch (err) {
      if (paymentMethod === "online" && createdOrderId && paymentToken) {
        try {
          await cancelUnpaidOrder(createdOrderId, paymentToken, phoneDigits);
        } catch {
          /* best-effort stock restore */
        }
        setError(
          `${err instanceof Error ? err.message : "Online payment failed"}. Your online order was not completed (not COD). Please try Pay online again.`,
        );
      } else {
        setError(err instanceof Error ? err.message : "Checkout failed");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-[#f3efe6] py-6 md:py-10">
      <div className="container-pad">
    <div className="rounded-[1.35rem] border border-[#efeae2] bg-[#fbf9f6] px-4 py-6 shadow-[0_8px_30px_rgba(80,60,30,0.04)] md:px-8 md:py-7">
      <nav className="mb-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[12px] text-[#8d877e]">
        <Link href="/cart" className="hover:text-ink">Cart</Link>
        <StepArrow />
        <span className="font-semibold text-ink">01 Information &amp; Shipping</span>
        <StepArrow />
        <span>02 Payment</span>
        <StepArrow />
        <span>03 Confirmation</span>
      </nav>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[1.7rem] font-semibold tracking-tight text-forest">Checkout</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-[#6f6a63]">
            <span className="font-semibold text-[#0f6b45]">COD</span> available up to{" "}
            <span className="font-semibold text-[#0b3d2e]">{formatINR(COD_MAX)}</span>. Above that, please{" "}
            <span className="font-semibold text-[#0f6b45]">pay online</span>.
            <br />
            <span className="font-semibold text-[#9a3412]">GST &amp; delivery included. No extra charges.</span>
          </p>
        </div>
        {!token || !customer ? (
          <div className="flex max-w-xs items-center gap-2.5 rounded-xl border border-[#e8b15a] bg-[#fff4d6] px-3 py-2">
            <p className="text-[12px] font-medium leading-snug text-[#3f2a12]">
              <span className="mr-1.5 inline-flex rounded-md bg-[#9a3412] px-1.5 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wide text-white">
                Guest
              </span>
              No account yet. You can still place this order.
            </p>
            <Link
              href={checkoutLoginHref("/checkout")}
              className="shrink-0 rounded-lg bg-[#0f3d2e] px-3 py-1.5 text-[12px] font-semibold !text-white shadow-sm hover:bg-[#08281e]"
            >
              Sign in
            </Link>
          </div>
        ) : null}
      </div>

      <form onSubmit={onSubmit} className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22.5rem]">
        <div className="space-y-4">
          <section className="rounded-2xl border border-[#ece7df] bg-white p-4 md:p-5">
            <CardTitle step="1" title="Contact Information" />
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <IconField icon={<UserIcon />}>
                <input
                  name="name"
                  required
                  defaultValue={customer?.name || ""}
                  placeholder="Full Name"
                  autoComplete="name"
                  className={inputClass}
                />
              </IconField>
              <label className="relative block">
                <span className="pointer-events-none absolute left-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5 text-[#8d877e]">
                  <PhoneIcon />
                  <IndiaFlag />
                  <span className="text-xs font-semibold text-ink">+91</span>
                </span>
                <input
                  name="phone"
                  required
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  title="10-digit mobile number"
                  defaultValue={String(customer?.phone || "").replace(/\D/g, "").slice(-10)}
                  onInput={(e) => {
                    e.currentTarget.value = e.currentTarget.value.replace(/\D/g, "").slice(0, 10);
                  }}
                  placeholder="Phone Number"
                  autoComplete="tel-national"
                  className={`${inputClass} pl-[6.6rem]`}
                />
              </label>
              <div className="md:col-span-2">
                <IconField icon={<MailIcon />}>
                  <input
                    name="email"
                    type="email"
                    defaultValue={
                      /@users\.abhimantrit\.local$/i.test(customer?.email || "") ? "" : customer?.email || ""
                    }
                    placeholder="Email Address"
                    autoComplete="email"
                    className={inputClass}
                  />
                </IconField>
                <p className="mt-1.5 pl-1 text-[11px] text-[#8d877e]">For order updates &amp; digital invoice</p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[#ece7df] bg-white p-4 md:p-5">
            <CardTitle step="2" title="Shipping Address" />
            <div className="mt-4 grid gap-3">
              <IconField icon={<HomeIcon />}>
                <input
                  name="line1"
                  required
                  placeholder="House / Flat no., Building, Street"
                  autoComplete="address-line1"
                  className={inputClass}
                />
              </IconField>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  name="line2"
                  placeholder="Area, Colony, Sector (optional)"
                  autoComplete="address-line2"
                  className={plainClass}
                />
                <input name="landmark" placeholder="Landmark (optional)" className={plainClass} />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  name="pincode"
                  required
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  title="6-digit pincode"
                  onInput={(e) => {
                    e.currentTarget.value = e.currentTarget.value.replace(/\D/g, "").slice(0, 6);
                  }}
                  placeholder="Pincode (6 digits)"
                  autoComplete="postal-code"
                  className={plainClass}
                />
                <input name="city" required placeholder="City" autoComplete="address-level2" className={plainClass} />
                <input name="state" required placeholder="State" autoComplete="address-level1" className={plainClass} />
              </div>
              <input name="notes" placeholder="Order notes / delivery instructions (optional)" className={plainClass} />
            </div>
          </section>

          <section className="rounded-2xl border border-[#ece7df] bg-white p-4 md:p-5">
            <CardTitle step="3" title="Payment Method" />
            <div className="mt-4 grid gap-3">
              {/* Wallet — Astrotalk-style: show balance, enable only if enough */}
              <label
                className={`rounded-xl border p-3.5 transition ${
                  !token || !customer
                    ? "cursor-pointer border-[#e6e1d8] bg-white"
                    : !walletAllowed
                      ? "cursor-not-allowed border-[#e6e1d8] bg-[#fafafa] opacity-70"
                      : paymentMethod === "wallet"
                        ? "cursor-pointer border-[#1f6b4a] bg-[#f4faf6]"
                        : "cursor-pointer border-[#e6e1d8] bg-white"
                }`}
              >
                <span className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="pay"
                    checked={paymentMethod === "wallet"}
                    disabled={Boolean(token && customer && !walletAllowed)}
                    onChange={() => {
                      if (!token || !customer) {
                        window.location.href = checkoutLoginHref("/checkout");
                        return;
                      }
                      if (walletAllowed) setPaymentMethod("wallet");
                    }}
                    className="mt-1 accent-[#1f6b4a]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-ink">Siddhmantrit Wallet</span>
                      {token && customer ? (
                        <span className="rounded-full bg-[#fff4d6] px-2.5 py-0.5 text-[11px] font-bold text-[#8a5a00]">
                          {walletLoading
                            ? "Loading…"
                            : walletBalance != null
                              ? `Bal ${formatINR(walletBalance)}`
                              : "Balance unavailable"}
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-forest underline underline-offset-2">
                          Sign in
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block text-[12px] leading-snug text-[#8d877e]">
                      {!token || !customer
                        ? "Sign in to pay instantly from your wallet balance."
                        : walletLoading
                          ? "Checking wallet balance…"
                          : walletEnough
                            ? `Pay ${formatINR(total)} from wallet — instant confirmation.`
                            : walletBalance == null
                              ? "Could not load wallet. Use online payment or try again."
                              : `Need ${formatINR(total)}. Recharge wallet or pay online.`}
                    </span>
                    {token && customer && !walletEnough && walletBalance != null ? (
                      <Link
                        href="/wallet"
                        className="mt-2 inline-flex text-[12px] font-semibold text-forest underline underline-offset-2"
                      >
                        Recharge wallet
                      </Link>
                    ) : null}
                  </span>
                </span>
              </label>

              <label
                className={`cursor-pointer rounded-xl border p-3.5 transition ${
                  paymentMethod === "online" ? "border-[#1f6b4a] bg-[#f4faf6]" : "border-[#e6e1d8] bg-white"
                }`}
              >
                <span className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="pay"
                    checked={paymentMethod === "online"}
                    onChange={() => setPaymentMethod("online")}
                    className="mt-1 accent-[#1f6b4a]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold text-ink">Pay online with Easebuzz</span>
                    <span className="mt-0.5 block text-[12px] text-[#8d877e]">
                      Choose a method on the secure payment page
                    </span>
                    <OnlineMethods />
                  </span>
                </span>
              </label>

              <label
                className={`rounded-xl border p-3.5 transition ${
                  !codAllowed
                    ? "cursor-not-allowed border-[#e6e1d8] bg-[#fafafa] opacity-60"
                    : paymentMethod === "cod"
                      ? "cursor-pointer border-[#1f6b4a] bg-[#f4faf6]"
                      : "cursor-pointer border-[#e6e1d8] bg-white"
                }`}
              >
                <span className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="pay"
                    checked={paymentMethod === "cod"}
                    disabled={!codAllowed}
                    onChange={() => {
                      if (codAllowed) setPaymentMethod("cod");
                    }}
                    className="mt-0.5 accent-[#1f6b4a]"
                  />
                  <span>
                    <span className="block text-[13px] font-semibold text-ink">Cash on Delivery (COD)</span>
                    <span className="mt-1 block text-[12px] leading-snug text-[#8d877e]">
                      {codAllowed
                        ? `Available on orders below ${formatINR(COD_MAX)}. Pay cash at delivery.`
                        : `Orders of ${formatINR(COD_MAX)} and above need online payment.`}
                    </span>
                  </span>
                </span>
              </label>
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24">
          <div className="rounded-2xl border border-[#ece7df] bg-white p-4 shadow-[0_10px_28px_rgba(80,60,30,0.06)] md:p-5">
            <h2 className="text-[15px] font-semibold text-ink">Order Summary</h2>
            <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto">
              {items.map((item) => (
                <li key={`${item.productId}-${item.variantId || "base"}`} className="flex gap-3">
                  <Link href={item.slug ? `/product/${item.slug}` : "/shop"} className="shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveImageUrl(item.image)}
                      alt={item.title}
                      className="h-14 w-14 rounded-lg bg-[#f6f3ee] object-cover"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[13px] font-medium leading-snug text-ink">{item.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#8d877e]">
                      Qty: {item.qty}
                      {item.variantLabel ? ` · ${item.variantLabel}` : ""}
                    </p>
                  </div>
                  <p className="shrink-0 whitespace-nowrap text-[13px] font-semibold text-ink">
                    {formatINR(item.unitSalePrice * item.qty)}
                  </p>
                </li>
              ))}
            </ul>

            <div className="mt-3 border-t border-[#f0ebe3] pt-3">
              <p className="mb-1 text-[11px] text-[#6f6a63]">Coupon code (optional)</p>
              <div className="flex gap-1.5">
                <input
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value);
                    if (!e.target.value.trim()) {
                      setCoupon(null);
                      setCouponMsg("");
                    }
                  }}
                  placeholder="Enter code"
                  autoComplete="off"
                  className="h-8 min-w-0 flex-1 rounded-md border border-[#e6e1d8] bg-white px-2.5 text-[12px] text-ink outline-none placeholder:text-[#9a948a] focus:border-forest"
                />
                <button
                  type="button"
                  onClick={applyCoupon}
                  className="h-8 shrink-0 rounded-md bg-[#1f6b4a] px-2.5 text-[11px] font-bold tracking-wide text-white hover:bg-forest-deep"
                >
                  APPLY
                </button>
              </div>
              {couponMsg ? (
                <p className={`mt-2 text-xs ${coupon ? "text-[#1f6b4a]" : "text-sale"}`}>{couponMsg}</p>
              ) : null}
            </div>

            <div className="mt-4 space-y-2 border-t border-[#f0ebe3] pt-4 text-[13px]">
              <div className="flex justify-between text-[#6f6a63]">
                <span>Subtotal</span>
                <span className="font-medium text-ink">{formatINR(subtotal)}</span>
              </div>
              {discount > 0 ? (
                <div className="flex justify-between font-medium text-[#1f6b4a]">
                  <span>Coupon {coupon?.code}</span>
                  <span>-{formatINR(discount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between text-[#6f6a63]">
                <span>Delivery</span>
                <span className="font-semibold text-[#0f6b45]">Included</span>
              </div>
              <div className="flex items-end justify-between pt-1">
                <span>
                  <span className="block text-[13px] font-semibold text-ink">Total</span>
                  <span className="text-[11px] font-semibold text-[#9a3412]">GST and delivery included. No extra charges.</span>
                </span>
                <span className="text-[15px] font-bold text-ink">{formatINR(total)}</span>
              </div>
            </div>

            {error ? <p className="mt-3 rounded-lg bg-sale/10 px-3 py-2 text-sm text-sale">{error}</p> : null}

            <button
              type="submit"
              disabled={loading}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#1f4d3a] py-3.5 text-[13px] font-bold tracking-wide text-white hover:bg-forest-deep disabled:opacity-60"
            >
              <LockIcon />
              {loading
                ? "PROCESSING…"
                : paymentMethod === "cod"
                  ? `PLACE COD ORDER ${formatINR(total)}`
                  : paymentMethod === "wallet"
                    ? `PAY ${formatINR(total)} FROM WALLET`
                    : `PAY ${formatINR(total)} & PLACE ORDER`}
              <ArrowIcon />
            </button>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#8d877e]">
              <span className="inline-flex items-center gap-1"><LockIcon /> 100% Secure Checkout</span>
              <span className="inline-flex items-center gap-1"><StarIcon /> Energized &amp; Verified</span>
              <span className="inline-flex items-center gap-1"><TruckIcon /> Fast Dispatch</span>
            </div>
          </div>
        </aside>
      </form>
    </div>
      </div>
    </div>
  );
}

function CardTitle({ step, title }: { step: string; title: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#ddd6cc] text-[11px] font-semibold text-[#6f6a63]">
        {step}
      </span>
      <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
    </div>
  );
}

function IconField({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <label className="relative block">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8d877e]">{icon}</span>
      {children}
    </label>
  );
}

function StepArrow() {
  return <span aria-hidden className="text-[#c4beb4]">→</span>;
}

function OnlineMethods() {
  const item = "inline-flex items-center gap-1 rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#3d4a5c]";
  return (
    <span className="mt-2 flex flex-wrap items-center gap-1.5" aria-label="Credit card, debit card, UPI and netbanking">
      <span className={item}><CreditIcon /> Credit Card</span>
      <span className={item}><DebitIcon /> Debit Card</span>
      <span className={item}><UpiIcon /> UPI</span>
      <span className={item}><BankIcon /> NetBanking</span>
    </span>
  );
}

function CreditIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
      <rect x="1.2" y="3.4" width="13.6" height="9.2" rx="1.6" fill="none" stroke="#5c6bc0" strokeWidth="1.3" />
      <path d="M1.2 6.2h13.6" stroke="#5c6bc0" strokeWidth="1.3" />
    </svg>
  );
}

function DebitIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
      <rect x="1.2" y="3.4" width="13.6" height="9.2" rx="1.6" fill="none" stroke="#5c6bc0" strokeWidth="1.3" />
      <rect x="3" y="7.2" width="3.2" height="2.4" rx="0.4" fill="none" stroke="#5c6bc0" strokeWidth="1.1" />
    </svg>
  );
}

function UpiIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
      <path d="M5.4 1.6 2.6 14.4h2.6L8 1.6H5.4z" fill="#0a8f3c" />
      <path d="M8.6 1.6 5.8 14.4H8.4l2.8-12.8H8.6z" fill="#f26b1f" />
      <path d="M9.2 5.6 14 8.2 9.2 10.8V5.6z" fill="#6d7278" />
    </svg>
  );
}

function BankIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#5c6bc0" strokeWidth="1.2" aria-hidden>
      <path d="M1.6 6.4 8 2.4l6.4 4" strokeLinejoin="round" />
      <path d="M2.4 6.6h11.2M4 6.6v4.6M8 6.6v4.6M12 6.6v4.6M2 11.6h12" strokeLinecap="round" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5 19c1.4-3 3.8-4.5 7-4.5S17.6 16 19 19" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M8 4h3l1.2 3.2-1.8 1.1a12 12 0 0 0 5.3 5.3l1.1-1.8L20 13v3a2 2 0 0 1-2.2 2A16 16 0 0 1 4 6.2 2 2 0 0 1 6 4h2z" />
    </svg>
  );
}

function IndiaFlag() {
  return (
    <svg width="16" height="11" viewBox="0 0 16 11" aria-hidden className="shrink-0 overflow-hidden rounded-[1px]">
      <rect width="16" height="3.7" fill="#FF9933" />
      <rect y="3.7" width="16" height="3.6" fill="#fff" />
      <rect y="7.3" width="16" height="3.7" fill="#138808" />
      <circle cx="8" cy="5.5" r="1.2" fill="none" stroke="#000080" strokeWidth="0.5" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M4 7l8 6 8-6" />
    </svg>
  );
}

function HomeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M4 11.5 12 4l8 7.5" />
      <path d="M7 10.5V20h10v-9.5" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="m12 3 2.4 6.6H21l-5.4 4 2 6.4L12 16.8 6.4 20l2-6.4L3 9.6h6.6L12 3z" />
    </svg>
  );
}

function TruckIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M3 7h11v8H3zM14 10h4l3 3v2h-7" />
      <circle cx="7" cy="17.5" r="1.5" />
      <circle cx="17" cy="17.5" r="1.5" />
    </svg>
  );
}
