"use client";

import { FormEvent, useEffect, useState } from "react";
import type {
  StoreOrder,
  StoreOrderItem,
  StoreReturnReason,
  StoreReturnType,
} from "@/types/product";
import { createReturnRequest } from "@/lib/api";
import { formatINR, resolveImageUrl } from "@/lib/format";

const REASONS: Array<{ id: StoreReturnReason; label: string; hint: string }> = [
  { id: "damaged", label: "Damaged in transit", hint: "Arrived broken or with shipping damage" },
  { id: "defective", label: "Defective", hint: "Product issue affecting intended use" },
  { id: "incorrect", label: "Wrong item", hint: "Different from what you ordered" },
  { id: "missing", label: "Missing item", hint: "Something from the order was not delivered" },
  { id: "other", label: "Other", hint: "Tell us more in the notes" },
];

type Props = {
  open: boolean;
  type: StoreReturnType;
  order: StoreOrder;
  item: StoreOrderItem;
  token: string;
  onClose: () => void;
  onSubmitted: () => void;
};

export function ReturnReplaceModal({
  open,
  type,
  order,
  item,
  token,
  onClose,
  onSubmitted,
}: Props) {
  const [reason, setReason] = useState<StoreReturnReason>("damaged");
  const [notes, setNotes] = useState("");
  const [qty, setQty] = useState(1);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const maxQty = Math.max(1, Number(item.quantity) || 1);

  useEffect(() => {
    if (!open) return;
    setReason("damaged");
    setNotes("");
    setQty(1);
    setError("");
    setSubmitting(false);
  }, [open, order._id, item.productId, type]);

  if (!open) return null;

  const title = type === "replace" ? "Request replacement" : "Request return";
  const img = resolveImageUrl(item.image || "");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await createReturnRequest(token, {
        type,
        reason,
        orderId: order._id,
        orderNumber: order.orderNumber,
        productId: item.productId ? String(item.productId) : undefined,
        quantity: qty,
        notes: notes.trim(),
      });
      onSubmitted();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit request");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-forest/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="return-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-forest/10 bg-[#fbf8f1] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-forest/10 bg-[#fbf8f1]/95 px-5 py-4 backdrop-blur">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brass">
              {order.orderNumber}
            </p>
            <h2 id="return-modal-title" className="mt-1 font-display text-2xl text-forest">
              {title}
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
          <div className="flex gap-3 rounded-2xl border border-forest/10 bg-white/70 p-3">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-mist">
              {img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={img} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-[10px] text-ink-soft">
                  No image
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-ink">{item.title || "Item"}</p>
              <p className="mt-0.5 text-sm text-ink-soft">
                Qty {item.quantity || 1}
                {item.variantLabel ? ` · ${item.variantLabel}` : ""}
              </p>
              <p className="mt-1 text-sm font-semibold text-forest">
                {formatINR(item.lineTotal ?? (item.unitSalePrice || 0) * (item.quantity || 1))}
              </p>
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
              Reason
            </legend>
            <div className="grid gap-2">
              {REASONS.map((r) => {
                const active = reason === r.id;
                return (
                  <label
                    key={r.id}
                    className={[
                      "flex cursor-pointer items-start gap-3 rounded-2xl border px-3.5 py-3 transition",
                      active
                        ? "border-forest/35 bg-forest/[0.06]"
                        : "border-forest/10 bg-white/50 hover:border-forest/25",
                    ].join(" ")}
                  >
                    <input
                      type="radio"
                      name="reason"
                      value={r.id}
                      checked={active}
                      onChange={() => setReason(r.id)}
                      className="mt-1 accent-[var(--forest)]"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-ink">{r.label}</span>
                      <span className="mt-0.5 block text-xs text-ink-soft">{r.hint}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {maxQty > 1 ? (
            <label className="block space-y-1.5">
              <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
                Quantity
              </span>
              <select
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                className="w-full rounded-xl border border-forest/15 bg-white/80 px-3 py-3 text-sm outline-none focus:border-forest/40"
              >
                {Array.from({ length: maxQty }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <label className="block space-y-1.5">
            <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
              Notes {reason === "other" ? "(required)" : "(optional)"}
            </span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Share photos later via WhatsApp if needed — describe what happened."
              className="w-full resize-y rounded-xl border border-forest/15 bg-white/80 px-3.5 py-3 text-sm leading-relaxed outline-none focus:border-forest/40"
              maxLength={2000}
            />
          </label>

          <p className="text-[12.5px] leading-relaxed text-ink-soft">
            Requests are reviewed under our{" "}
            <a href="/policies/refund" className="font-medium text-forest underline underline-offset-2">
              Refund, Return &amp; Replacement Policy
            </a>
            . Eligible for delivered orders within 7 days.
          </p>

          {error ? <p className="text-sm text-sale">{error}</p> : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-3 text-sm font-semibold text-ink-soft transition hover:bg-forest/5 hover:text-forest"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-forest px-5 py-3 text-sm font-semibold tracking-wide text-white transition hover:bg-forest-deep disabled:opacity-60"
            >
              {submitting ? "Submitting…" : title}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
