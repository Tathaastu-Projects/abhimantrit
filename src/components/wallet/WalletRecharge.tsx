"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { getWalletSuggestedAmounts } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import {
  DEFAULT_WALLET_AMOUNT,
  MIN_WALLET_AMOUNT,
  WALLET_PACKS_FALLBACK,
  promoLineForAmount,
  totalCreditForAmount,
  type WalletPack,
} from "@/components/wallet/wallet-packs";

const QUICK_ADD = [50, 100] as const;

export function WalletRecharge() {
  const token = useAuthStore((s) => s.token);
  const [packs, setPacks] = useState<WalletPack[]>(WALLET_PACKS_FALLBACK);
  const [loadingPacks, setLoadingPacks] = useState(true);
  const [packsError, setPacksError] = useState("");
  const [amount, setAmount] = useState(DEFAULT_WALLET_AMOUNT);
  const [customDraft, setCustomDraft] = useState(String(DEFAULT_WALLET_AMOUNT));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadingPacks(true);
      setPacksError("");
      try {
        const res = await getWalletSuggestedAmounts({ token, pageSize: 20, page: 1 });
        const next = Array.isArray(res.data?.packs) ? res.data.packs : [];
        if (!cancelled && next.length) {
          setPacks(next);
          const preferred =
            next.find((p) => p.amount === DEFAULT_WALLET_AMOUNT) ||
            next.find((p) => p.popular) ||
            next[0];
          if (preferred) {
            setAmount(preferred.amount);
            setCustomDraft(String(preferred.amount));
          }
        }
      } catch (err) {
        if (!cancelled) {
          setPacksError(
            err instanceof Error ? err.message : "Could not load recharge packs",
          );
          setPacks(WALLET_PACKS_FALLBACK);
        }
      } finally {
        if (!cancelled) setLoadingPacks(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const promo = useMemo(() => promoLineForAmount(amount, packs), [amount, packs]);
  const selectedPack = packs.find((p) => p.amount === amount) || null;
  const canProceed = amount >= MIN_WALLET_AMOUNT;
  const credit = totalCreditForAmount(amount, packs);

  function applyAmount(next: number) {
    const safe = Math.max(0, Math.min(100000, Math.floor(next) || 0));
    setAmount(safe);
    setCustomDraft(safe ? String(safe) : "");
  }

  function onCustomChange(raw: string) {
    const digits = raw.replace(/\D/g, "").slice(0, 6);
    setCustomDraft(digits);
    if (digits) setAmount(Number(digits));
    else setAmount(0);
  }

  const proceedHref = selectedPack?.suggestedAmountId
    ? `/wallet/payment?amount=${amount}&sid=${encodeURIComponent(selectedPack.suggestedAmountId)}`
    : `/wallet/payment?amount=${amount}`;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-ink-soft transition hover:text-forest"
      >
        <BackArrow />
        Wallet
      </Link>

      <div className="mt-5 flex items-end justify-between gap-3 rounded-2xl border border-[var(--border)] bg-white px-4 py-3.5 shadow-[0_4px_18px_rgba(15,61,46,0.05)] sm:px-5">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-ink-soft">
            Available balance
          </p>
          <p className="mt-0.5 font-display text-2xl font-semibold text-forest">₹0</p>
        </div>
        <p className="text-right text-xs leading-relaxed text-ink-soft">
          Use wallet balance on
          <br />
          checkout &amp; consultations
        </p>
      </div>

      <div className="mt-8">
        <label htmlFor="wallet-amount" className="text-sm text-ink-soft">
          Enter Amount here
        </label>
        <div className="mt-2 flex flex-wrap items-end gap-3">
          <div className="min-w-[8rem] flex-1 border-b-2 border-ink pb-1">
            <input
              id="wallet-amount"
              type="text"
              inputMode="numeric"
              value={customDraft}
              onChange={(e) => onCustomChange(e.target.value)}
              className="w-full bg-transparent text-3xl font-semibold tracking-tight text-ink outline-none"
              aria-label="Recharge amount"
            />
          </div>
          <div className="flex gap-2 pb-1">
            {QUICK_ADD.map((add) => (
              <button
                key={add}
                type="button"
                onClick={() => applyAmount(amount + add)}
                className="rounded-full border border-forest/25 bg-white px-3.5 py-1.5 text-sm font-semibold text-ink transition hover:border-brass hover:bg-[#fff8e8]"
              >
                + ₹{add}
              </button>
            ))}
          </div>
        </div>
      </div>

      {promo ? (
        <div className="mt-5 flex items-center gap-2.5 rounded-xl bg-[#FFF4D6] px-4 py-3 text-sm font-medium text-ink">
          <PercentBadge />
          <span>{promo}</span>
        </div>
      ) : null}

      {packsError ? (
        <p className="mt-4 text-sm text-ink-soft">
          Showing saved packs — {packsError}
        </p>
      ) : null}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-3.5">
        {loadingPacks
          ? Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton h-[108px] rounded-xl" />
            ))
          : packs.map((pack) => {
              const selected = pack.amount === amount;
              return (
                <button
                  key={pack.suggestedAmountId || pack.amount}
                  type="button"
                  onClick={() => applyAmount(pack.amount)}
                  className={cn(
                    "relative flex flex-col overflow-hidden rounded-xl border bg-white text-left transition",
                    selected
                      ? "border-[#F3B754] shadow-[0_0_0_3px_rgba(243,183,84,0.35)]"
                      : "border-[var(--border)] hover:border-brass/50 hover:shadow-[0_6px_16px_rgba(15,61,46,0.06)]",
                  )}
                >
                  {pack.popular ? (
                    <span className="absolute -top-0 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded bg-[#e11d48] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
                      Most Popular
                    </span>
                  ) : null}
                  <span className="flex flex-1 items-center justify-center px-3 py-5 text-lg font-bold text-ink sm:py-6 sm:text-xl">
                    ₹{pack.amount.toLocaleString("en-IN")}
                  </span>
                  <span className="bg-[#E8F6EC] px-2 py-2 text-center text-xs font-semibold text-[#1B7A3D]">
                    {pack.extraPercent}% Extra
                  </span>
                </button>
              );
            })}
      </div>

      {selectedPack && selectedPack.extraPercent > 0 ? (
        <p className="mt-4 text-center text-sm text-ink-soft">
          You get{" "}
          <span className="font-semibold text-forest">
            ₹{credit.toLocaleString("en-IN")}
          </span>{" "}
          in wallet for ₹{amount.toLocaleString("en-IN")} recharge
        </p>
      ) : null}

      {canProceed ? (
        <Link
          href={proceedHref}
          className="mt-6 flex w-full items-center justify-center rounded-xl bg-[#F3B754] py-3.5 text-base font-bold tracking-wide text-ink shadow-[0_8px_20px_rgba(243,183,84,0.35)] transition hover:bg-[#efad3d]"
        >
          Proceed
        </Link>
      ) : (
        <button
          type="button"
          disabled
          className="mt-6 w-full cursor-not-allowed rounded-xl bg-[#F3B754]/45 py-3.5 text-base font-bold tracking-wide text-ink/50"
        >
          Proceed
        </button>
      )}
      <p className="mt-3 text-center text-xs text-ink-soft">
        Minimum recharge ₹{MIN_WALLET_AMOUNT} · GST extra at payment
      </p>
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

function PercentBadge() {
  return (
    <span
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#22A45A] text-[11px] font-bold text-white"
      aria-hidden
    >
      %
    </span>
  );
}
