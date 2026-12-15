"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/cn";
import { createWalletCheckout, getWalletSuggestedAmounts } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { checkoutLoginHref } from "@/lib/requireCheckoutLogin";
import {
  DEFAULT_WALLET_AMOUNT,
  MIN_WALLET_AMOUNT,
  WALLET_OFFER_CODE,
  WALLET_PACKS_FALLBACK,
  extraCashForAmount,
  totalCreditForAmount,
  type WalletPack,
} from "@/components/wallet/wallet-packs";

type PayMethod = "upi" | "card" | "netbanking" | "wallet";

const METHODS: { id: PayMethod; label: string; hint: string }[] = [
  { id: "upi", label: "UPI", hint: "GPay, PhonePe, Paytm & more" },
  { id: "card", label: "Credit / Debit Card", hint: "Visa, Mastercard, RuPay" },
  { id: "netbanking", label: "Net Banking", hint: "All major banks" },
  { id: "wallet", label: "Other Wallets", hint: "Paytm, Amazon Pay" },
];

export function WalletPayment() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl px-4 py-16">
          <div className="skeleton h-48 rounded-2xl" />
        </div>
      }
    >
      <WalletPaymentInner />
    </Suspense>
  );
}

function WalletPaymentInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = useAuthStore((s) => s.token);
  const customer = useAuthStore((s) => s.customer);

  const amount = useMemo(() => {
    const raw = Number(searchParams.get("amount") || DEFAULT_WALLET_AMOUNT);
    if (!Number.isFinite(raw) || raw < MIN_WALLET_AMOUNT) return DEFAULT_WALLET_AMOUNT;
    return Math.floor(raw);
  }, [searchParams]);
  const sid = searchParams.get("sid") || "";

  const [packs, setPacks] = useState<WalletPack[]>(WALLET_PACKS_FALLBACK);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await getWalletSuggestedAmounts({ token, pageSize: 20, page: 1 });
        const next = Array.isArray(res.data?.packs) ? res.data.packs : [];
        if (!cancelled && next.length) setPacks(next);
      } catch {
        /* keep fallback */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const matchedPack =
    (sid ? packs.find((p) => p.suggestedAmountId === sid) : null) ||
    packs.find((p) => p.amount === amount) ||
    null;
  const payAmount = matchedPack?.amount ?? amount;
  const bonus = matchedPack
    ? extraCashForAmount(matchedPack.amount, packs)
    : extraCashForAmount(amount, packs);
  const walletCredit = matchedPack
    ? totalCreditForAmount(matchedPack.amount, packs)
    : totalCreditForAmount(amount, packs);
  const hasOffer = bonus > 0;
  const suggestedAmountId = matchedPack?.suggestedAmountId || sid;

  const [offerOn, setOfferOn] = useState(hasOffer);
  const [showModal, setShowModal] = useState(hasOffer);
  const [method, setMethod] = useState<PayMethod | null>(null);

  useEffect(() => {
    if (!hasOffer) {
      setShowModal(false);
      setOfferOn(false);
      return;
    }
    setOfferOn(true);
    const t = window.setTimeout(() => setShowModal(true), 120);
    return () => window.clearTimeout(t);
  }, [hasOffer, amount, packs]);

  function removeOffer() {
    setOfferOn(false);
    setShowModal(false);
  }

  async function payNow() {
    if (!method || paying) return;
    setPayError("");

    if (!token || !customer) {
      const next = `/wallet/payment?amount=${payAmount}${
        suggestedAmountId ? `&sid=${encodeURIComponent(suggestedAmountId)}` : ""
      }`;
      window.location.href = checkoutLoginHref(next);
      return;
    }

    if (!suggestedAmountId) {
      setPayError("Please go back and select a recharge pack again.");
      return;
    }

    setPaying(true);
    try {
      const phone = String(customer.phone || "").replace(/\D/g, "").slice(-10);
      const res = await createWalletCheckout(
        {
          suggestedAmountId,
          firstname: customer.name || "Customer",
          email: customer.email,
          phone,
          metadata: { pay_method_pref: method },
        },
        { token },
      );

      const paymentUrl = res.data?.paymentUrl;
      if (!paymentUrl) {
        throw new Error("Payment link was not created. Please try again.");
      }
      // Easebuzz hosted page — access_key already embedded in paymentUrl by backend.
      window.location.assign(paymentUrl);
    } catch (err) {
      setPayError(err instanceof Error ? err.message : "Payment failed. Please try again.");
      setPaying(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6 sm:py-10">
      <button
        type="button"
        onClick={() => router.push("/wallet")}
        className="inline-flex items-center gap-1.5 text-sm text-ink-soft transition hover:text-forest"
      >
        <BackArrow />
        Change amount
      </button>

      <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight text-ink sm:text-[1.75rem]">
        Payment Information
      </h1>

      <div className="mt-5 overflow-hidden rounded-2xl border border-[var(--border)] bg-white shadow-[0_6px_22px_rgba(15,61,46,0.06)]">
        <div className="space-y-3 px-5 py-5 text-sm">
          <Row label="Recharge Amount" value={`₹ ${payAmount.toLocaleString("en-IN")}`} />
          {offerOn && bonus > 0 ? (
            <Row label="Bonus credit" value={`+ ₹ ${bonus.toLocaleString("en-IN")}`} />
          ) : null}
          <Row
            label="Credit to wallet"
            value={`₹ ${(offerOn ? walletCredit : payAmount).toLocaleString("en-IN")}`}
          />
          <div className="border-t border-[var(--border)] pt-3">
            <Row
              label="Amount to pay"
              value={`₹ ${payAmount.toLocaleString("en-IN")}`}
              strong
            />
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] bg-[#faf8f3] px-5 py-3">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B7A3D]">
            <ShieldIcon />
            100% safe and secure payments via Easebuzz
          </p>
          <Link href="/wallet" className="text-xs font-semibold text-[#2563eb] hover:underline">
            Change amount
          </Link>
        </div>
      </div>

      {!token || !customer ? (
        <p className="mt-3 rounded-xl border border-brass/30 bg-[#FFF8E8] px-4 py-3 text-sm text-ink">
          Please{" "}
          <Link
            href={checkoutLoginHref(
              `/wallet/payment?amount=${payAmount}${
                suggestedAmountId ? `&sid=${encodeURIComponent(suggestedAmountId)}` : ""
              }`,
            )}
            className="font-semibold text-forest underline underline-offset-2"
          >
            sign in
          </Link>{" "}
          to continue with wallet recharge.
        </p>
      ) : null}

      {offerOn && bonus > 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-[#7BC99A] bg-[#EDF9F1] px-4 py-3.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-ink">
                <span className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-[13px] text-forest">
                  {WALLET_OFFER_CODE}
                </span>{" "}
                applied
              </p>
              <p className="mt-2 inline-flex items-center gap-2 text-sm text-ink">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#22A45A] text-white">
                  <CheckIcon />
                </span>
                ₹{bonus.toLocaleString("en-IN")} extra in Siddhmantrit wallet with this recharge
              </p>
            </div>
            <button
              type="button"
              aria-label="Remove offer"
              onClick={removeOffer}
              className="rounded-full p-1 text-[#1B7A3D] hover:bg-white/80"
            >
              <CloseIcon />
            </button>
          </div>
        </div>
      ) : null}

      <section className="mt-8">
        <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-ink-soft">Cards</h2>
        <div className="mt-2.5 space-y-2">
          {METHODS.filter((m) => m.id === "card").map((m) => (
            <MethodRow
              key={m.id}
              method={m}
              selected={method === m.id}
              onSelect={() => setMethod(m.id)}
            />
          ))}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-ink-soft">Others</h2>
        <div className="mt-2.5 space-y-2">
          {METHODS.filter((m) => m.id !== "card").map((m) => (
            <MethodRow
              key={m.id}
              method={m}
              selected={method === m.id}
              onSelect={() => setMethod(m.id)}
            />
          ))}
        </div>
      </section>

      {payError ? (
        <p className="mt-4 text-sm text-[#b42318]">{payError}</p>
      ) : null}

      <button
        type="button"
        disabled={!method || paying}
        onClick={payNow}
        className={cn(
          "mt-8 w-full rounded-xl py-3.5 text-base font-bold tracking-wide transition",
          method && !paying
            ? "bg-[#F3B754] text-ink shadow-[0_8px_20px_rgba(243,183,84,0.35)] hover:bg-[#efad3d]"
            : "cursor-not-allowed bg-[#F3B754]/50 text-ink/45",
        )}
      >
        {paying
          ? "Opening secure payment…"
          : method
            ? `Pay ₹${payAmount.toLocaleString("en-IN")}`
            : "Select a payment method"}
      </button>
      <p className="mt-3 text-center text-xs text-ink-soft">
        You will complete payment on Easebuzz (UPI / card / netbanking).
      </p>

      {showModal && offerOn && bonus > 0 ? (
        <OfferModal bonus={bonus} onClose={() => setShowModal(false)} />
      ) : null}
    </div>
  );
}

function Row({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className={cn("text-ink-soft", strong && "font-semibold text-ink")}>{label}</span>
      <span className={cn("tabular-nums text-ink", strong && "text-base font-bold")}>{value}</span>
    </div>
  );
}

function MethodRow({
  method,
  selected,
  onSelect,
}: {
  method: { id: PayMethod; label: string; hint: string };
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border bg-white px-4 py-3.5 text-left transition",
        selected
          ? "border-[#F3B754] shadow-[0_0_0_2px_rgba(243,183,84,0.3)]"
          : "border-[var(--border)] hover:border-brass/40",
      )}
    >
      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-mist text-forest">
        <PayMethodIcon id={method.id} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-ink">{method.label}</span>
        <span className="block text-xs text-ink-soft">{method.hint}</span>
      </span>
      <span
        className={cn(
          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
          selected ? "border-[#F3B754] bg-[#F3B754]" : "border-stone-300",
        )}
        aria-hidden
      >
        {selected ? <span className="h-2 w-2 rounded-full bg-ink" /> : null}
      </span>
    </button>
  );
}

function OfferModal({ bonus, onClose }: { bonus: number; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wallet-offer-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white px-6 pb-7 pt-10 text-center shadow-[0_24px_60px_rgba(0,0,0,0.25)]"
        onClick={(e) => e.stopPropagation()}
      >
        <Confetti />
        <p className="relative z-10 text-sm font-semibold tracking-wide text-brass">
          {WALLET_OFFER_CODE} applied
        </p>
        <h2
          id="wallet-offer-title"
          className="relative z-10 mt-3 font-display text-2xl font-semibold leading-snug text-ink sm:text-[1.65rem]"
        >
          ₹{bonus.toLocaleString("en-IN")} extra in Siddhmantrit wallet with this recharge
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="relative z-10 mt-8 w-full rounded-full bg-[#F3B754] py-3.5 text-base font-bold text-ink shadow-[0_8px_20px_rgba(243,183,84,0.4)] transition hover:bg-[#efad3d]"
        >
          Woohoo!
        </button>
      </div>
    </div>
  );
}

function Confetti() {
  const bits = [
    "left-6 top-4 bg-[#F3B754]",
    "left-12 top-10 bg-[#22A45A]",
    "left-20 top-3 bg-[#e11d48]",
    "right-8 top-5 bg-[#2563eb]",
    "right-16 top-11 bg-[#F3B754]",
    "right-5 top-14 bg-[#c084fc]",
    "left-1/2 top-2 bg-[#22A45A]",
    "left-[40%] top-8 bg-[#fb7185]",
  ];
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-24" aria-hidden>
      {bits.map((cls, i) => (
        <span
          key={i}
          className={cn(
            "absolute h-2 w-2 rounded-[2px]",
            i % 3 === 0 && "h-2.5 w-1.5 rotate-45",
            i % 2 === 0 && "rounded-full",
            cls,
          )}
        />
      ))}
    </div>
  );
}

function BackArrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2l8 3v6c0 5.25-3.4 9.74-8 11-4.6-1.26-8-5.75-8-11V5l8-3z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
      <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
    </svg>
  );
}

function PayMethodIcon({ id }: { id: PayMethod }) {
  if (id === "upi") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M7 4l5 16 5-16" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === "netbanking") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M3 10l9-6 9 6M5 10v8h14v-8M9 18v-4h6v4" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === "wallet") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <rect x="3" y="6" width="18" height="13" rx="2.5" />
        <path d="M3 10h18" />
        <circle cx="16.5" cy="14.5" r="1.2" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <path d="M2.5 10h19" />
      <path d="M7 15h4" strokeLinecap="round" />
    </svg>
  );
}
