"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import {
  getWalletHistory,
  getWalletSummary,
  type WalletBalance,
  type WalletHistoryEntry,
} from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { checkoutLoginHref } from "@/lib/requireCheckoutLogin";
import {
  DEFAULT_WALLET_AMOUNT,
  MIN_WALLET_AMOUNT,
  WALLET_PACKS_FALLBACK,
  promoLineForAmount,
  totalCreditForAmount,
  type WalletPack,
} from "@/components/wallet/wallet-packs";

const QUICK_ADD = [50, 100] as const;

function formatInr(value: number) {
  return value.toLocaleString("en-IN", {
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

function formatHistoryDate(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function friendlyReason(reason: string) {
  const raw = String(reason || "").trim();
  if (!raw) return "Wallet update";
  if (/^checkout$/i.test(raw)) return "Checkout payment";
  if (/store order/i.test(raw)) return "Store order payment";
  return raw;
}

export function WalletRecharge() {
  const token = useAuthStore((s) => s.token);
  const customer = useAuthStore((s) => s.customer);
  const [packs, setPacks] = useState<WalletPack[]>([]);
  const [balance, setBalance] = useState<WalletBalance | null>(null);
  const [history, setHistory] = useState<WalletHistoryEntry[]>([]);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyHasNext, setHistoryHasNext] = useState(false);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [loadingMoreHistory, setLoadingMoreHistory] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [amount, setAmount] = useState(DEFAULT_WALLET_AMOUNT);
  const [customDraft, setCustomDraft] = useState(String(DEFAULT_WALLET_AMOUNT));

  const isLoggedIn = Boolean(token && customer);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError("");

      // Guest: never call balance APIs (no default user_id). Show packs only.
      if (!token || !customer) {
        setBalance(null);
        setHistory([]);
        setHistoryHasNext(false);
        setHistoryTotal(0);
        setPacks(WALLET_PACKS_FALLBACK);
        setAmount(DEFAULT_WALLET_AMOUNT);
        setCustomDraft(String(DEFAULT_WALLET_AMOUNT));
        if (!cancelled) setLoading(false);
        return;
      }

      try {
        const res = await getWalletSummary({
          token,
          pageSize: 20,
          page: 1,
          historyPageSize: 20,
          historyPage: 1,
        });
        if (cancelled) return;

        const nextPacks = Array.isArray(res.data?.packs) ? res.data.packs : [];
        if (nextPacks.length) {
          setPacks(nextPacks);
          const preferred =
            nextPacks.find((p) => p.amount === DEFAULT_WALLET_AMOUNT) ||
            nextPacks.find((p) => p.popular) ||
            nextPacks[0];
          if (preferred) {
            setAmount(preferred.amount);
            setCustomDraft(String(preferred.amount));
          }
        } else {
          setPacks(WALLET_PACKS_FALLBACK);
        }

        if (res.data?.balance) setBalance(res.data.balance);

        const hist = res.data?.history;
        if (hist) {
          setHistory(Array.isArray(hist.items) ? hist.items : []);
          setHistoryPage(hist.page || 1);
          setHistoryHasNext(Boolean(hist.hasNext));
          setHistoryTotal(Number(hist.total) || 0);
        }

        if (
          res.data?.partial?.balance ||
          res.data?.partial?.packs ||
          res.data?.partial?.history
        ) {
          setLoadError("Some wallet data could not be refreshed");
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Could not load wallet",
          );
          setBalance(null);
          setHistory([]);
          setPacks(WALLET_PACKS_FALLBACK);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, customer]);

  const promo = useMemo(() => promoLineForAmount(amount, packs), [amount, packs]);
  const selectedPack = packs.find((p) => p.amount === amount) || null;
  const canProceed = amount >= MIN_WALLET_AMOUNT;
  const credit = totalCreditForAmount(amount, packs);
  const available = balance?.availableBalance ?? 0;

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

  async function loadMoreHistory() {
    if (!historyHasNext || loadingMoreHistory) return;
    setLoadingMoreHistory(true);
    try {
      const nextPage = historyPage + 1;
      const res = await getWalletHistory({
        token,
        page: nextPage,
        pageSize: 20,
      });
      const items = Array.isArray(res.data?.items) ? res.data.items : [];
      setHistory((prev) => [...prev, ...items]);
      setHistoryPage(res.data?.page || nextPage);
      setHistoryHasNext(Boolean(res.data?.hasNext));
      setHistoryTotal(Number(res.data?.total) || historyTotal);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Could not load more history",
      );
    } finally {
      setLoadingMoreHistory(false);
    }
  }

  const proceedHref = selectedPack?.suggestedAmountId
    ? `/wallet/payment?amount=${amount}&sid=${encodeURIComponent(selectedPack.suggestedAmountId)}`
    : `/wallet/payment?amount=${amount}`;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-ink-soft transition hover:text-forest"
      >
        <BackArrow />
        Wallet
      </Link>

      {loadError ? (
        <p className="mt-4 text-sm text-ink-soft">{loadError}</p>
      ) : null}

      {/* Desktop: left balance+history | right recharge. Mobile: balance → recharge → history */}
      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(280px,0.95fr)_minmax(0,1.35fr)] lg:items-start lg:gap-8">
        {/* LEFT — balance */}
        <aside className="order-1 space-y-5 lg:sticky lg:top-24">
          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-white shadow-[0_4px_18px_rgba(15,61,46,0.05)]">
            <div className="px-4 py-4 sm:px-5">
              <p className="text-xs font-medium uppercase tracking-[0.08em] text-ink-soft">
                Available balance
              </p>
              {!isLoggedIn ? (
                <>
                  <p className="mt-1 font-display text-3xl font-semibold text-ink-soft/40">₹—</p>
                  <p className="mt-2 text-sm text-ink-soft">
                    Sign in to see your wallet balance.
                  </p>
                  <Link
                    href={checkoutLoginHref("/wallet")}
                    className="mt-3 inline-flex rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-white hover:bg-forest-deep"
                  >
                    Sign in
                  </Link>
                </>
              ) : loading && !balance ? (
                <div className="skeleton mt-1.5 h-9 w-32 rounded-md" />
              ) : (
                <>
                  <p className="mt-1 font-display text-3xl font-semibold text-forest">
                    ₹{formatInr(available)}
                  </p>
                  {customer?.name ? (
                    <p className="mt-1.5 text-xs text-ink-soft">Hi, {customer.name}</p>
                  ) : (
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
                      Use on checkout &amp; consultations
                    </p>
                  )}
                </>
              )}
            </div>

            {isLoggedIn ? (
              <div className="grid grid-cols-2 gap-px border-t border-[var(--border)] bg-[var(--border)]">
                <div className="bg-[#fffdf8] px-4 py-3 sm:px-5">
                  <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-ink-soft">
                    Total credit
                  </p>
                  {loading && !balance ? (
                    <div className="skeleton mt-1.5 h-5 w-20 rounded" />
                  ) : (
                    <>
                      <p className="mt-0.5 text-sm font-semibold text-[#1B7A3D]">
                        ₹{formatInr(balance?.totalCredit ?? 0)}
                      </p>
                      <p className="mt-1 text-[11px] leading-snug text-ink-soft">
                        Last: {formatHistoryDate(balance?.lastCreditAt) || "—"}
                      </p>
                    </>
                  )}
                </div>
                <div className="bg-[#fffdf8] px-4 py-3 sm:px-5">
                  <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-ink-soft">
                    Total debit
                  </p>
                  {loading && !balance ? (
                    <div className="skeleton mt-1.5 h-5 w-20 rounded" />
                  ) : (
                    <>
                      <p className="mt-0.5 text-sm font-semibold text-ink">
                        ₹{formatInr(balance?.totalDebit ?? 0)}
                      </p>
                      <p className="mt-1 text-[11px] leading-snug text-ink-soft">
                        Last: {formatHistoryDate(balance?.lastDebitAt) || "—"}
                      </p>
                    </>
                  )}
                </div>
              </div>
            ) : null}
          </div>

          {/* History — under balance on left (desktop); after recharge on mobile */}
          <section className="order-3 hidden lg:block">
            <HistoryPanel
              loading={loading && isLoggedIn}
              history={history}
              historyTotal={historyTotal}
              historyHasNext={historyHasNext}
              loadingMoreHistory={loadingMoreHistory}
              onLoadMore={loadMoreHistory}
              loggedIn={isLoggedIn}
            />
          </section>
        </aside>

        {/* RIGHT — recharge packs */}
        <section className="order-2 min-w-0">
          <div className="rounded-2xl border border-[var(--border)] bg-white px-4 py-5 shadow-[0_4px_18px_rgba(15,61,46,0.04)] sm:px-6 sm:py-6">
            <h2 className="font-display text-xl font-semibold text-ink">Recharge wallet</h2>
            <p className="mt-0.5 text-xs text-ink-soft">Choose a pack or enter a custom amount</p>

            <div className="mt-5">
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

            <div className="mt-6 grid grid-cols-2 gap-3 pt-3 sm:grid-cols-3 xl:grid-cols-4 xl:gap-3.5">
              {loading && packs.length === 0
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
                          "relative flex flex-col rounded-xl border bg-white text-left transition",
                          pack.popular ? "overflow-visible" : "overflow-hidden",
                          selected
                            ? "border-[#F3B754] shadow-[0_0_0_3px_rgba(243,183,84,0.35)]"
                            : "border-[var(--border)] hover:border-brass/50 hover:shadow-[0_6px_16px_rgba(15,61,46,0.06)]",
                        )}
                      >
                        {pack.popular ? (
                          <span className="absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded bg-[#e11d48] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
                            Most Popular
                          </span>
                        ) : null}
                        <span
                          className={cn(
                            "flex flex-1 items-center justify-center px-3 text-lg font-bold text-ink sm:text-xl",
                            pack.popular ? "rounded-t-xl pt-6 pb-5 sm:pt-7 sm:pb-6" : "py-5 sm:py-6",
                          )}
                        >
                          ₹{pack.amount.toLocaleString("en-IN")}
                        </span>
                        <span className="rounded-b-xl bg-[#E8F6EC] px-2 py-2 text-center text-xs font-semibold text-[#1B7A3D]">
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
        isLoggedIn ? (
          <Link
            href={proceedHref}
            className="mt-6 flex w-full items-center justify-center rounded-xl bg-[#F3B754] py-3.5 text-base font-bold tracking-wide text-ink shadow-[0_8px_20px_rgba(243,183,84,0.35)] transition hover:bg-[#efad3d]"
          >
            Proceed
          </Link>
        ) : (
          <Link
            href={checkoutLoginHref(proceedHref)}
            className="mt-6 flex w-full items-center justify-center rounded-xl bg-[#F3B754] py-3.5 text-base font-bold tracking-wide text-ink shadow-[0_8px_20px_rgba(243,183,84,0.35)] transition hover:bg-[#efad3d]"
          >
            Sign in to recharge
          </Link>
        )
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
        Minimum recharge ₹{MIN_WALLET_AMOUNT}
        {!isLoggedIn ? " · Sign in required for payment" : ""}
      </p>
          </div>
        </section>

        {/* History on mobile (below recharge) */}
        <section className="order-3 lg:hidden">
          <HistoryPanel
            loading={loading && isLoggedIn}
            history={history}
            historyTotal={historyTotal}
            historyHasNext={historyHasNext}
            loadingMoreHistory={loadingMoreHistory}
            onLoadMore={loadMoreHistory}
            loggedIn={isLoggedIn}
          />
        </section>
      </div>
    </div>
  );
}

function HistoryPanel({
  loading,
  history,
  historyTotal,
  historyHasNext,
  loadingMoreHistory,
  onLoadMore,
  loggedIn,
}: {
  loading: boolean;
  history: WalletHistoryEntry[];
  historyTotal: number;
  historyHasNext: boolean;
  loadingMoreHistory: boolean;
  onLoadMore: () => void;
  loggedIn: boolean;
}) {
  return (
    <div>
      <div>
        <h2 className="font-display text-xl font-semibold text-ink">Transaction history</h2>
        <p className="mt-0.5 text-xs text-ink-soft">
          Credits &amp; debits
          {loggedIn && historyTotal ? ` · ${historyTotal} total` : ""}
        </p>
      </div>

      <div className="mt-3 max-h-[min(28rem,60vh)] overflow-y-auto rounded-2xl border border-[var(--border)] bg-white lg:max-h-[min(36rem,70vh)]">
        {!loggedIn ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm text-ink-soft">Sign in to view your transactions.</p>
            <Link
              href={checkoutLoginHref("/wallet")}
              className="mt-3 inline-flex text-sm font-semibold text-forest underline underline-offset-2"
            >
              Sign in
            </Link>
          </div>
        ) : loading && history.length === 0 ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton h-14 rounded-xl" />
            ))}
          </div>
        ) : history.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-ink-soft">
            No wallet transactions yet.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {history.map((row) => {
              const isCredit = row.type === "CREDIT";
              return (
                <li
                  key={row.entryId}
                  className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {friendlyReason(row.reason)}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-soft">
                      {formatHistoryDate(row.createdAt)}
                      {row.reference ? ` · ${row.reference}` : ""}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p
                      className={cn(
                        "text-sm font-bold tabular-nums",
                        isCredit ? "text-[#1B7A3D]" : "text-[#b42318]",
                      )}
                    >
                      {isCredit ? "+" : "−"}₹{formatInr(Math.abs(row.amount))}
                    </p>
                    <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
                      {isCredit ? "Credit" : "Debit"}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {historyHasNext ? (
        <button
          type="button"
          onClick={onLoadMore}
          disabled={loadingMoreHistory}
          className="mt-3 w-full rounded-xl border border-forest/20 bg-white py-2.5 text-sm font-semibold text-forest transition hover:bg-mist disabled:opacity-60"
        >
          {loadingMoreHistory ? "Loading…" : "Load more"}
        </button>
      ) : null}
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
