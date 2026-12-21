"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { trackMyOrder, trackOrder } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { formatINR } from "@/lib/format";
import { CancelOrderModal } from "@/components/account/CancelOrderModal";
import type { StoreOrder } from "@/types/product";

type TrackedOrder = {
  _id?: string;
  orderNumber: string;
  status: string;
  paymentMethod?: string;
  paymentStatus?: string;
  cancelledAt?: string | null;
  cancelledBy?: string;
  cancellationReason?: string;
  refundStatus?: string;
  refundedAmountInr?: number;
  canCancel?: boolean;
  pricing?: {
    subtotal?: number;
    discount?: number;
    shipping?: number;
    total?: number;
  };
  items?: Array<{
    title?: string;
    quantity?: number;
    variantLabel?: string;
    lineTotal?: number;
    unitSalePrice?: number;
  }>;
  shippingAddress?: {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
    country?: string;
  };
  shipping?: {
    carrier?: string;
    waybill?: string;
    trackingUrl?: string;
    carrierStatus?: string;
    expectedDelivery?: string | null;
  };
  customer?: { name?: string; phone?: string; email?: string };
  createdAt?: string;
  updatedAt?: string;
};

const TIMELINE = [
  { key: "placed", label: "Order placed", hint: "We received your order" },
  { key: "confirmed", label: "Confirmed", hint: "Payment / COD confirmed" },
  { key: "packed", label: "Packed", hint: "Ready at the warehouse" },
  { key: "shipped", label: "Shipped", hint: "On the way to you" },
  { key: "delivered", label: "Delivered", hint: "Order completed" },
] as const;

function statusIndex(status: string) {
  if (status === "cancelled") return -1;
  const idx = TIMELINE.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

function formatDate(value?: string) {
  if (!value) return "";
  try {
    return new Date(value).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return value;
  }
}

export function OrderTimeline({
  order,
  token,
  guestPhone,
  onCancelled,
}: {
  order: TrackedOrder;
  token?: string | null;
  guestPhone?: string;
  onCancelled?: (updated: StoreOrder, message: string) => void;
}) {
  const [cancelOpen, setCancelOpen] = useState(false);
  const cancelled = order.status === "cancelled";
  const canCancel = order.status !== "delivered" && order.status !== "cancelled";
  const current = statusIndex(order.status);

  return (
    <div className="mt-8 rounded-2xl border border-[var(--border)] bg-white/70 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest/70">
            Order tracker
          </p>
          <h2 className="mt-1 font-display text-2xl text-ink">{order.orderNumber}</h2>
          {order.createdAt ? (
            <p className="mt-1 text-sm text-ink-soft">Placed {formatDate(order.createdAt)}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
              cancelled ? "bg-sale/10 text-sale" : "bg-forest/10 text-forest"
            }`}
          >
            {cancelled ? "Cancelled" : order.status}
          </span>
          {canCancel ? (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="rounded-full border border-sale/40 bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-wide text-sale transition hover:bg-sale hover:text-white"
            >
              Cancel order
            </button>
          ) : null}
        </div>
      </div>

      {order.shipping?.waybill ? (
        <div className="mt-4 rounded-xl border border-forest/15 bg-forest/5 px-4 py-3 text-sm">
          <p className="font-semibold text-ink">
            Courier AWB: <span className="font-mono">{order.shipping.waybill}</span>
          </p>
          {order.shipping.carrierStatus ? (
            <p className="mt-1 text-ink-soft">Delhivery: {order.shipping.carrierStatus}</p>
          ) : null}
          {order.shipping.trackingUrl ? (
            <a
              href={order.shipping.trackingUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block text-sm font-semibold text-forest underline"
            >
              Track on Delhivery
            </a>
          ) : null}
        </div>
      ) : null}

      {cancelled ? (
        <div className="mt-6 rounded-xl bg-pink-soft px-4 py-3 text-sm text-ink-soft space-y-1">
          <p>
            This order was cancelled
            {order.cancelledAt ? ` on ${formatDate(order.cancelledAt)}` : ""}
            {order.paymentStatus === "failed" ? " (payment not completed)." : "."}
          </p>
          {order.cancellationReason ? (
            <p className="text-xs">Reason: {order.cancellationReason}</p>
          ) : null}
          {order.refundStatus && order.refundStatus !== "not_required" ? (
            <p className="text-xs">
              Refund status:{" "}
              <span className="font-medium capitalize">{order.refundStatus}</span>
              {order.refundStatus === "refunded"
                ? " — initiated to your original payment method (usually reflects in 5–7 business days)."
                : order.refundStatus === "pending"
                  ? " — our team is reviewing and processing your refund."
                  : ""}
            </p>
          ) : null}
        </div>
      ) : (
        <ol className="relative mt-8 space-y-0 border-l-2 border-[var(--border)] pl-6">
          {TIMELINE.map((step, idx) => {
            const done = idx <= current;
            const active = idx === current;
            return (
              <li key={step.key} className="relative pb-8 last:pb-0">
                <span
                  className={`absolute -left-[1.55rem] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                    done ? "border-forest bg-forest" : "border-[var(--border)] bg-white"
                  }`}
                  aria-hidden
                >
                  {done ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                </span>
                <p
                  className={`text-sm font-semibold ${
                    active ? "text-forest" : done ? "text-ink" : "text-ink-soft"
                  }`}
                >
                  {step.label}
                </p>
                <p className="mt-0.5 text-xs text-ink-soft">{step.hint}</p>
              </li>
            );
          })}
        </ol>
      )}

      <div className="mt-6 grid gap-4 border-t border-[var(--border)] pt-6 text-sm md:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest/70">Payment</p>
          <p className="mt-2 text-ink">
            {(order.paymentMethod || "—").toUpperCase()}
            {order.paymentStatus ? ` · ${order.paymentStatus}` : ""}
          </p>
          {order.pricing?.total != null ? (
            <p className="mt-1 font-semibold text-ink">{formatINR(order.pricing.total)}</p>
          ) : null}
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest/70">Ship to</p>
          {order.shippingAddress ? (
            <div className="mt-2 space-y-0.5 text-ink-soft">
              {order.customer?.name ? (
                <p className="font-medium text-ink">{order.customer.name}</p>
              ) : null}
              <p>{order.shippingAddress.line1}</p>
              {order.shippingAddress.line2 ? <p>{order.shippingAddress.line2}</p> : null}
              <p>
                {[order.shippingAddress.city, order.shippingAddress.state, order.shippingAddress.pincode]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>
          ) : (
            <p className="mt-2 text-ink-soft">—</p>
          )}
        </div>
      </div>

      {order.items?.length ? (
        <div className="mt-6 border-t border-[var(--border)] pt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest/70">Items</p>
          <ul className="mt-3 space-y-3">
            {order.items.map((item, i) => (
              <li
                key={`${item.title}-${i}`}
                className="flex items-start justify-between gap-4 text-sm"
              >
                <div>
                  <p className="font-medium text-ink">{item.title || "Item"}</p>
                  <p className="text-ink-soft">
                    Qty {item.quantity || 1}
                    {item.variantLabel ? ` · ${item.variantLabel}` : ""}
                  </p>
                </div>
                <p className="shrink-0 text-ink">
                  {formatINR(item.lineTotal ?? (item.unitSalePrice || 0) * (item.quantity || 1))}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {cancelOpen ? (
        <CancelOrderModal
          open
          order={{
            _id: order._id || order.orderNumber,
            orderNumber: order.orderNumber,
            status: order.status,
            paymentMethod: order.paymentMethod,
            paymentStatus: order.paymentStatus,
            pricing: order.pricing,
            items: order.items,
          }}
          token={token}
          guestPhone={guestPhone}
          onClose={() => setCancelOpen(false)}
          onCancelled={(updated, message) => {
            onCancelled?.(updated, message);
          }}
        />
      ) : null}
    </div>
  );
}

function TrackForm() {
  const searchParams = useSearchParams();
  const token = useAuthStore((s) => s.token);
  const customer = useAuthStore((s) => s.customer);
  const loggedIn = Boolean(token && customer);

  const initialOrder = searchParams.get("orderNumber") || "";
  const [orderNumber, setOrderNumber] = useState(initialOrder);
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(false);
  const [autoTried, setAutoTried] = useState(false);

  async function loadTrack(opts?: { order?: string; phone?: string }) {
    const num = String(opts?.order ?? orderNumber).trim();
    if (!num) {
      setError("Enter your order number");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    try {
      if (loggedIn && token) {
        const res = await trackMyOrder(num, token);
        setResult(res.data as TrackedOrder);
      } else {
        const ph = String(opts?.phone ?? phone).replace(/\D/g, "");
        if (ph.length < 10) {
          throw new Error("Enter the 10-digit phone used at checkout");
        }
        const res = await trackOrder(num, ph);
        setResult(res.data as TrackedOrder);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not find order");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (autoTried) return;
    if (!initialOrder) return;
    if (loggedIn && token) {
      setAutoTried(true);
      void loadTrack({ order: initialOrder });
    }
    // Guests still need phone — don't auto-submit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOrder, loggedIn, token, autoTried]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await loadTrack();
  }

  return (
    <div className="container-pad max-w-xl py-12">
      <h1 className="font-display text-4xl">Track order</h1>
      {loggedIn ? (
        <p className="mt-2 text-ink-soft">
          You&apos;re signed in as <span className="font-medium text-ink">{customer?.name}</span>.
          Enter your order number — no phone needed. Or open an order from{" "}
          <Link href="/account" className="font-semibold text-forest underline underline-offset-2">
            My account
          </Link>
          .
        </p>
      ) : (
        <p className="mt-2 text-ink-soft">
          Enter your order number and the phone used at checkout.{" "}
          <Link href="/account" className="font-semibold text-forest underline underline-offset-2">
            Sign in
          </Link>{" "}
          to track with order number only.
        </p>
      )}

      <form onSubmit={onSubmit} className="mt-8 space-y-3">
        <input
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          required
          placeholder="Order number (e.g. TST-20260916-1234)"
          className="w-full rounded-xl border border-[var(--border)] bg-white/70 px-4 py-3 text-sm outline-none"
        />
        {!loggedIn ? (
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            placeholder="Phone used at checkout"
            className="w-full rounded-xl border border-[var(--border)] bg-white/70 px-4 py-3 text-sm outline-none"
          />
        ) : null}
        <button type="submit" disabled={loading} className="btn btn-primary">
          {loading ? "Checking…" : "Show tracker"}
        </button>
      </form>
      {error ? <p className="mt-4 text-sm text-sale">{error}</p> : null}
      {toast ? (
        <p className="mt-4 rounded-xl border border-forest/20 bg-emerald-50 px-4 py-3 text-sm text-forest">
          {toast}
        </p>
      ) : null}
      {result ? (
        <OrderTimeline
          order={result}
          token={loggedIn ? token : null}
          guestPhone={loggedIn ? undefined : phone.replace(/\D/g, "")}
          onCancelled={(updated, message) => {
            setResult((prev) => (prev ? { ...prev, ...updated, status: "cancelled" } : prev));
            setToast(message || "Order cancelled.");
          }}
        />
      ) : null}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="container-pad py-12">
          <div className="skeleton h-40" />
        </div>
      }
    >
      <TrackForm />
    </Suspense>
  );
}
