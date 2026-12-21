"use client";

import { FormEvent, useState } from "react";
import type { StoreCancelReason, StoreOrder } from "@/types/product";
import { cancelMyOrder, cancelOrderByNumber } from "@/lib/api";
import { formatINR, resolveImageUrl } from "@/lib/format";

const CANCEL_REASONS: Array<{ id: StoreCancelReason; label: string; hint: string }> = [
  { id: "ordered_by_mistake", label: "Ordered by mistake", hint: "Wrong item, quantity, or duplicate order" },
  { id: "changed_mind", label: "Changed my mind", hint: "No longer need this item right now" },
  { id: "wrong_address", label: "Need to change address or phone", hint: "Want to reorder with updated delivery details" },
  { id: "payment_change", label: "Need to change payment method", hint: "Switch between COD, UPI/Card, or Wallet" },
  { id: "delivery_delay", label: "Delivery takes too long", hint: "Expected delivery time doesn't work for me" },
  { id: "found_better_price", label: "Found a better alternative", hint: "Prefer a different product or variation" },
  { id: "other", label: "Other reason", hint: "Optional note below" },
];

type Props = {
  open: boolean;
  order: StoreOrder;
  token?: string | null;
  guestPhone?: string;
  onClose: () => void;
  onCancelled: (updated: StoreOrder, message: string) => void;
};

function refundExpectation(order: StoreOrder) {
  const method = String(order.paymentMethod || "").toLowerCase();
  const payStatus = String(order.paymentStatus || "").toLowerCase();
  if (method === "online" && payStatus === "paid") {
    return "Paid online — refund is automatically initiated to your original UPI/Card/Bank account and usually reflects within 5–7 business days.";
  }
  if (method === "wallet" && payStatus === "paid") {
    return "Paid via Wallet — our team will credit the refund back to your wallet shortly.";
  }
  if (method === "online" && payStatus === "pending") {
    return "Online payment is still pending — cancelling now closes this order without charging you.";
  }
  return "Cash on Delivery — no payment was charged.";
}

export function CancelOrderModal({
  open,
  order,
  token,
  guestPhone,
  onClose,
  onCancelled,
}: Props) {
  const [reason, setReason] = useState<StoreCancelReason>("changed_mind");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const items = order.items || [];
  const firstImg = resolveImageUrl(items[0]?.image || "");
  const isShipped = order.status === "shipped" || order.status === "packed";

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const payload = { reason, notes: notes.trim() };
      const res = token
        ? await cancelMyOrder(order.orderNumber || order._id, payload, token)
        : await cancelOrderByNumber(order.orderNumber, { ...payload, phone: guestPhone });

      onCancelled(res.data || { ...order, status: "cancelled" }, res.message || "Order cancelled.");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not cancel order");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-forest/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-order-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-forest/10 bg-[#fbf8f1] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-forest/10 bg-[#fbf8f1]/95 px-5 py-4 backdrop-blur">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sale">
              Cancel order · {order.orderNumber}
            </p>
            <h2 id="cancel-order-modal-title" className="mt-1 font-display text-2xl text-forest">
              Confirm order cancellation
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-3 py-1.5 text-sm text-ink-soft transition hover:bg-forest/5 hover:text-forest"
            aria-label="Close"
          >
            Close
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-5 px-5 py-5">
          <div className="flex items-center gap-3 rounded-2xl border border-forest/10 bg-white/75 p-3">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-mist">
              {firstImg ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={firstImg} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-[10px] text-ink-soft">
                  Order
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-ink">
                {items[0]?.title || order.orderNumber}
                {items.length > 1 ? ` + ${items.length - 1} more` : ""}
              </p>
              <p className="mt-0.5 text-xs capitalize text-ink-soft">
                Current status: <span className="font-semibold text-forest">{order.status}</span>
                {order.pricing?.total != null ? ` · ${formatINR(order.pricing.total)}` : ""}
              </p>
            </div>
          </div>

          {isShipped ? (
            <div className="rounded-2xl border border-brass/35 bg-brass/10 px-4 py-3 text-xs leading-relaxed text-forest-deep">
              Your order is currently <strong>{order.status}</strong>. Cancelling now will notify
              the courier to stop delivery and initiate any applicable refund.
            </div>
          ) : null}

          <fieldset className="space-y-2">
            <legend className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
              Reason for cancellation
            </legend>
            <div className="grid gap-2">
              {CANCEL_REASONS.map((r) => {
                const active = reason === r.id;
                return (
                  <label
                    key={r.id}
                    className={[
                      "flex cursor-pointer items-start gap-3 rounded-2xl border px-3.5 py-2.5 transition",
                      active
                        ? "border-forest/35 bg-forest/[0.06]"
                        : "border-forest/10 bg-white/60 hover:border-forest/25",
                    ].join(" ")}
                  >
                    <input
                      type="radio"
                      name="cancelReason"
                      value={r.id}
                      checked={active}
                      onChange={() => setReason(r.id)}
                      className="mt-1 accent-[var(--forest)]"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-ink">{r.label}</span>
                      <span className="block text-xs text-ink-soft">{r.hint}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <label className="block space-y-1.5">
            <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
              Additional notes (optional)
            </span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Anything else you'd like us to know?"
              className="w-full resize-y rounded-xl border border-forest/15 bg-white/80 px-3.5 py-2.5 text-sm leading-relaxed outline-none focus:border-forest/40"
              maxLength={500}
            />
          </label>

          <div className="rounded-2xl border border-forest/10 bg-white/75 px-4 py-3 text-xs leading-relaxed text-ink-soft space-y-1">
            <p>
              <span className="font-semibold text-forest">Cancellation window: </span>
              Orders can be cancelled anytime before delivery (until marked delivered).
            </p>
            <p>
              <span className="font-semibold text-forest">Refund info: </span>
              {refundExpectation(order)}
            </p>
          </div>

          {error ? <p className="text-sm text-sale">{error}</p> : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-3 text-sm font-semibold text-ink-soft transition hover:bg-forest/5 hover:text-forest"
            >
              Keep order
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-sale px-5 py-3 text-sm font-semibold tracking-wide text-white transition hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? "Cancelling…" : "Confirm cancellation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
