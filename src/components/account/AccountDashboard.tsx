"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { StoreCustomer, StoreOrder, StoreReturnRequest } from "@/types/product";
import { getMyOrders, getMyReturns } from "@/lib/api";
import { OrderCard } from "@/components/account/OrderCard";

type TabId = "overview" | "orders" | "returns";

const TABS: Array<{ id: TabId; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "orders", label: "Orders" },
  { id: "returns", label: "Returns" },
];

const QUICK_LINKS = [
  { href: "/wishlist", label: "Wishlist", hint: "Saved pieces" },
  { href: "/track-order", label: "Track order", hint: "Live status" },
  { href: "/account/faqs", label: "FAQs", hint: "Help centre" },
  { href: "/policies/refund", label: "Return policy", hint: "Eligibility" },
] as const;

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "A";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[parts.length - 1][0] || ""}`.toUpperCase();
}

function formatWhen(value?: string) {
  if (!value) return "";
  try {
    return new Date(value).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return value;
  }
}

function statusTone(status: string) {
  if (status === "rejected") return "bg-sale/10 text-sale";
  if (status === "completed" || status === "approved") return "bg-emerald-50 text-forest";
  if (status === "reviewing") return "bg-brass/15 text-forest-deep";
  return "bg-forest/10 text-forest";
}

type Props = {
  token: string;
  customer: StoreCustomer;
  onLogout: () => void;
};

export function AccountDashboard({ token, customer, onLogout }: Props) {
  const [tab, setTab] = useState<TabId>("overview");
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [returns, setReturns] = useState<StoreReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ordersRes, returnsRes] = await Promise.allSettled([
        getMyOrders(token),
        getMyReturns(token),
      ]);
      setOrders(
        ordersRes.status === "fulfilled" ? ordersRes.value.data || [] : [],
      );
      setReturns(
        returnsRes.status === "fulfilled" ? returnsRes.value.data || [] : [],
      );
    } catch {
      setOrders([]);
      setReturns([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const openReturns = useMemo(
    () => returns.filter((r) => r.status === "pending" || r.status === "reviewing").length,
    [returns],
  );

  const firstName = customer.name.trim().split(/\s+/)[0] || customer.name;

  function onReturnSubmitted() {
    setToast("Request submitted — we’ll review it shortly.");
    setTab("returns");
    void load();
  }

  function onOrderCancelled(updated: StoreOrder, message: string) {
    setOrders((prev) =>
      prev.map((row) =>
        row.orderNumber === updated.orderNumber || row._id === updated._id
          ? { ...row, ...updated, status: "cancelled" }
          : row,
      ),
    );
    setToast(message || "Order cancelled.");
    void load();
  }

  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 65% 50% at 12% 0%, rgba(201,162,39,0.16), transparent 55%), radial-gradient(ellipse 45% 40% at 90% 8%, rgba(15,61,46,0.1), transparent 50%), linear-gradient(180deg, #f8f3ea 0%, #efe7d8 42%, #f7f3ec 100%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brass/55 to-transparent"
      />

      <div className="container-pad relative py-8 sm:py-12">
        <div className="mx-auto max-w-5xl">
          {/* Profile hero */}
          <div className="relative overflow-hidden rounded-[1.75rem] border border-forest/10 bg-gradient-to-br from-forest to-forest-deep text-white shadow-[0_24px_60px_-36px_rgba(15,61,46,0.85)]">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-brass/20 blur-3xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-20 left-10 h-48 w-48 rounded-full bg-white/10 blur-3xl"
            />
            <div className="relative flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 font-display text-2xl tracking-wide text-brass-soft ring-1 ring-white/20 sm:h-[4.5rem] sm:w-[4.5rem] sm:text-3xl">
                  {initials(customer.name)}
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brass-soft/90">
                    Your account
                  </p>
                  <h1 className="mt-1 font-display text-3xl leading-tight sm:text-4xl">
                    Hello, {firstName}
                  </h1>
                  <div className="mt-2 flex flex-col gap-0.5 text-sm text-white/75 sm:flex-row sm:flex-wrap sm:gap-x-4">
                    {customer.email ? <span>{customer.email}</span> : null}
                    {customer.phone ? <span>{customer.phone}</span> : null}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="self-start rounded-full border border-white/25 bg-white/5 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-white/15 sm:self-center"
              >
                Log out
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Account sections"
            className="mt-6 flex gap-1 overflow-x-auto rounded-full border border-forest/10 bg-white/70 p-1 shadow-sm backdrop-blur"
          >
            {TABS.map((t) => {
              const active = tab === t.id;
              const badge =
                t.id === "orders"
                  ? orders.length
                  : t.id === "returns"
                    ? openReturns || returns.length
                    : 0;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className={[
                    "relative flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition whitespace-nowrap",
                    active
                      ? "bg-forest text-white shadow-sm"
                      : "text-ink-soft hover:text-forest",
                  ].join(" ")}
                >
                  {t.label}
                  {badge > 0 ? (
                    <span
                      className={[
                        "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                        active ? "bg-white/20 text-white" : "bg-forest/10 text-forest",
                      ].join(" ")}
                    >
                      {badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {toast ? (
            <p
              className="mt-4 rounded-2xl border border-forest/15 bg-emerald-50/80 px-4 py-3 text-sm text-forest"
              role="status"
            >
              {toast}
            </p>
          ) : null}

          <div className="mt-6">
            {loading ? (
              <div className="space-y-3">
                <div className="skeleton h-28 rounded-3xl" />
                <div className="skeleton h-40 rounded-3xl" />
              </div>
            ) : null}

            {!loading && tab === "overview" ? (
              <div className="grid gap-5 lg:grid-cols-[1.35fr_0.9fr]">
                <div className="space-y-4">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl text-forest">Recent orders</h2>
                      <p className="mt-1 text-sm text-ink-soft">
                        Expand an order for items, tracking, and return options.
                      </p>
                    </div>
                    {orders.length ? (
                      <button
                        type="button"
                        onClick={() => setTab("orders")}
                        className="text-sm font-semibold text-forest underline underline-offset-4"
                      >
                        View all
                      </button>
                    ) : null}
                  </div>

                  {!orders.length ? (
                    <EmptyOrders />
                  ) : (
                    <div className="space-y-3">
                      {orders.slice(0, 3).map((order) => (
                        <OrderCard
                          key={order._id}
                          order={order}
                          token={token}
                          onReturnSubmitted={onReturnSubmitted}
                          onOrderCancelled={onOrderCancelled}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <aside className="space-y-4">
                  <div className="rounded-3xl border border-forest/10 bg-white/70 p-5 shadow-sm">
                    <h3 className="font-display text-xl text-forest">Quick links</h3>
                    <ul className="mt-4 space-y-2">
                      {QUICK_LINKS.map((link) => (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            className="group flex items-center justify-between rounded-2xl border border-transparent px-3 py-3 transition hover:border-forest/15 hover:bg-forest/[0.04]"
                          >
                            <span>
                              <span className="block text-sm font-semibold text-ink group-hover:text-forest">
                                {link.label}
                              </span>
                              <span className="text-xs text-ink-soft">{link.hint}</span>
                            </span>
                            <span className="text-forest/40 transition group-hover:translate-x-0.5 group-hover:text-forest">
                              →
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-3xl border border-brass/25 bg-gradient-to-br from-brass/15 to-transparent p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest/70">
                      Need help?
                    </p>
                    <p className="mt-2 font-display text-xl text-forest">
                      Returns &amp; replacements
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                      After delivery, open an order and choose Return or Replace on any item within
                      7 days.
                    </p>
                    <Link
                      href="/contact"
                      className="mt-4 inline-flex rounded-full bg-forest px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-forest-deep"
                    >
                      Contact support
                    </Link>
                  </div>
                </aside>
              </div>
            ) : null}

            {!loading && tab === "orders" ? (
              <div>
                <h2 className="font-display text-2xl text-forest">Your orders</h2>
                <p className="mt-1 text-sm text-ink-soft">
                  {orders.length
                    ? `${orders.length} order${orders.length === 1 ? "" : "s"} on this account`
                    : "Orders you place will appear here."}
                </p>
                <div className="mt-5 space-y-3">
                  {!orders.length ? (
                    <EmptyOrders />
                  ) : (
                    orders.map((order) => (
                      <OrderCard
                        key={order._id}
                        order={order}
                        token={token}
                        onReturnSubmitted={onReturnSubmitted}
                        onOrderCancelled={onOrderCancelled}
                      />
                    ))
                  )}
                </div>
              </div>
            ) : null}

            {!loading && tab === "returns" ? (
              <div>
                <h2 className="font-display text-2xl text-forest">Returns &amp; replacements</h2>
                <p className="mt-1 text-sm text-ink-soft">
                  Track requests you’ve submitted from delivered orders.
                </p>
                <div className="mt-5 space-y-3">
                  {!returns.length ? (
                    <div className="rounded-3xl border border-dashed border-forest/20 bg-white/50 px-6 py-12 text-center">
                      <p className="font-display text-xl text-forest">No requests yet</p>
                      <p className="mx-auto mt-2 max-w-sm text-sm text-ink-soft">
                        When an order is delivered, open it from Orders and tap Return or Replace on
                        an item.
                      </p>
                      <button
                        type="button"
                        onClick={() => setTab("orders")}
                        className="mt-5 rounded-full bg-forest px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white"
                      >
                        Go to orders
                      </button>
                    </div>
                  ) : (
                    returns.map((row) => (
                      <article
                        key={row.id}
                        className="rounded-3xl border border-forest/10 bg-white/75 p-4 sm:p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brass">
                              {row.type === "replace" ? "Replacement" : "Return"} · {row.orderNumber}
                            </p>
                            <h3 className="mt-1 font-medium text-ink">
                              {row.productTitle || "Item"}
                            </h3>
                            <p className="mt-1 text-sm text-ink-soft">
                              {row.reason}
                              {row.variantLabel ? ` · ${row.variantLabel}` : ""}
                              {` · Qty ${row.quantity}`}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] ${statusTone(row.status)}`}
                          >
                            {row.status}
                          </span>
                        </div>
                        {row.notes ? (
                          <p className="mt-3 rounded-2xl bg-mist/80 px-3 py-2 text-sm text-ink-soft">
                            {row.notes}
                          </p>
                        ) : null}
                        {row.adminNote ? (
                          <p className="mt-2 text-sm text-forest">
                            <span className="font-semibold">Update: </span>
                            {row.adminNote}
                          </p>
                        ) : null}
                        <p className="mt-3 text-xs text-ink-soft">
                          Submitted {formatWhen(row.createdAt)}
                        </p>
                      </article>
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

function EmptyOrders() {
  return (
    <div className="rounded-3xl border border-dashed border-forest/20 bg-white/50 px-6 py-12 text-center">
      <p className="font-display text-xl text-forest">No orders yet</p>
      <p className="mx-auto mt-2 max-w-sm text-sm text-ink-soft">
        Sacred pieces you purchase will show up here with tracking and return options.
      </p>
      <Link
        href="/shop"
        className="mt-5 inline-flex rounded-full bg-forest px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-forest-deep"
      >
        Browse the shop
      </Link>
    </div>
  );
}
