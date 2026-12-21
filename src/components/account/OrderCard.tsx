"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { StoreOrder, StoreOrderItem, StoreReturnType } from "@/types/product";
import { formatINR, resolveImageUrl } from "@/lib/format";
import { ReturnReplaceModal } from "@/components/account/ReturnReplaceModal";
import { CancelOrderModal } from "@/components/account/CancelOrderModal";

const RETURN_WINDOW_DAYS = 7;

const TIMELINE = ["placed", "confirmed", "packed", "shipped", "delivered"] as const;

function formatDate(value?: string) {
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
  if (status === "cancelled") return "bg-sale/10 text-sale";
  if (status === "delivered") return "bg-emerald-50 text-forest";
  if (status === "shipped") return "bg-brass/15 text-forest-deep";
  return "bg-forest/10 text-forest";
}

function canRequestReturn(order: StoreOrder) {
  if (order.status !== "delivered") return false;
  const anchor = order.deliveredAt || order.updatedAt || order.createdAt;
  if (!anchor) return false;
  const ms = Date.now() - new Date(anchor).getTime();
  return Number.isFinite(ms) && ms >= 0 && ms <= RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000;
}

function canCancelOrder(order: StoreOrder) {
  return order.status !== "delivered" && order.status !== "cancelled";
}

function progressIndex(status: string) {
  if (status === "cancelled") return -1;
  const idx = TIMELINE.indexOf(status as (typeof TIMELINE)[number]);
  return idx >= 0 ? idx : 0;
}

type Props = {
  order: StoreOrder;
  token: string;
  onReturnSubmitted: () => void;
  onOrderCancelled?: (updated: StoreOrder, message: string) => void;
};

export function OrderCard({ order, token, onReturnSubmitted, onOrderCancelled }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [modal, setModal] = useState<{
    type: StoreReturnType;
    item: StoreOrderItem;
  } | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);

  const items = order.items || [];
  const eligible = useMemo(() => canRequestReturn(order), [order]);
  const cancellable = canCancelOrder(order);
  const current = progressIndex(order.status);
  const preview = items.slice(0, 4);
  const extra = Math.max(0, items.length - preview.length);

  return (
    <>
      <article className="overflow-hidden rounded-3xl border border-forest/10 bg-white/75 shadow-[0_10px_40px_-28px_rgba(15,61,46,0.45)] transition hover:border-forest/20">
        <button
          type="button"
          className="flex w-full flex-col gap-4 p-4 text-left sm:flex-row sm:items-center sm:justify-between sm:p-5"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
        >
          <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
            <div className="flex -space-x-2">
              {preview.length ? (
                preview.map((item, i) => {
                  const src = resolveImageUrl(item.image || "");
                  return (
                    <div
                      key={`${item.productId || item.title}-${i}`}
                      className="relative h-12 w-12 overflow-hidden rounded-xl border-2 border-white bg-mist shadow-sm"
                    >
                      {src ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} alt="" className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                  );
                })
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-mist text-[10px] text-ink-soft">
                  —
                </div>
              )}
              {extra > 0 ? (
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-white bg-forest text-xs font-semibold text-white">
                  +{extra}
                </div>
              ) : null}
            </div>
            <div className="min-w-0">
              <p className="font-semibold tracking-wide text-ink">{order.orderNumber}</p>
              <p className="mt-0.5 text-sm text-ink-soft">
                {formatDate(order.createdAt)}
                {items.length ? ` · ${items.length} item${items.length === 1 ? "" : "s"}` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] ${statusTone(order.status)}`}
            >
              {order.status}
            </span>
            <span className="text-sm font-semibold text-forest">
              {order.pricing?.total != null ? formatINR(order.pricing.total) : "—"}
            </span>
            <span
              className={`ml-1 text-ink-soft transition ${expanded ? "rotate-180" : ""}`}
              aria-hidden
            >
              ▾
            </span>
          </div>
        </button>

        {order.status !== "cancelled" ? (
          <div className="border-t border-forest/10 px-4 pb-3 sm:px-5">
            <div className="flex items-center justify-between gap-2 pt-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
                Tracker · {order.status}
              </p>
              <Link
                href={`/track-order?orderNumber=${encodeURIComponent(order.orderNumber)}`}
                className="text-[11px] font-semibold text-forest underline underline-offset-2"
                onClick={(e) => e.stopPropagation()}
              >
                View full tracker
              </Link>
            </div>
            <div className="mt-2 flex gap-1">
              {TIMELINE.map((step, idx) => {
                const done = idx <= current;
                return (
                  <div
                    key={step}
                    className={`h-1.5 flex-1 rounded-full ${done ? "bg-forest" : "bg-forest/10"}`}
                    title={step}
                  />
                );
              })}
            </div>
            <div className="mt-1.5 flex justify-between text-[10px] capitalize text-ink-soft">
              <span>Placed</span>
              <span>Shipped</span>
              <span>Delivered</span>
            </div>
          </div>
        ) : null}

        {expanded ? (
          <div className="space-y-4 border-t border-forest/10 bg-[#faf7f0]/70 px-4 py-4 sm:px-5">
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/track-order?orderNumber=${encodeURIComponent(order.orderNumber)}`}
                className="rounded-full bg-forest px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-white transition hover:bg-forest-deep"
                onClick={(e) => e.stopPropagation()}
              >
                Open tracker
              </Link>
              {order.shipping?.trackingUrl ? (
                <a
                  href={order.shipping.trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full border border-forest/20 bg-white px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-forest transition hover:border-forest/40"
                  onClick={(e) => e.stopPropagation()}
                >
                  Delhivery{order.shipping.waybill ? ` · ${order.shipping.waybill}` : ""}
                </a>
              ) : null}
              {cancellable ? (
                <button
                  type="button"
                  className="rounded-full border border-sale/35 bg-white px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-sale transition hover:bg-sale hover:text-white"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCancelOpen(true);
                  }}
                >
                  Cancel order
                </button>
              ) : null}
              <span className="rounded-full bg-white/80 px-3.5 py-2 text-xs capitalize text-ink-soft">
                {(order.paymentMethod || "—").toUpperCase()}
                {order.paymentStatus ? ` · ${order.paymentStatus}` : ""}
              </span>
            </div>

            {order.status === "cancelled" && (order.cancellationReason || order.cancelledAt) ? (
              <div className="rounded-2xl border border-sale/20 bg-sale/5 px-3.5 py-2.5 text-xs text-ink-soft">
                <p className="font-semibold text-sale">
                  Cancelled{order.cancelledAt ? ` on ${formatDate(order.cancelledAt)}` : ""}
                  {order.cancelledBy ? ` (${order.cancelledBy})` : ""}
                </p>
                {order.cancellationReason ? (
                  <p className="mt-0.5">Reason: {order.cancellationReason}</p>
                ) : null}
                {order.refundStatus && order.refundStatus !== "not_required" ? (
                  <p className="mt-0.5">
                    Refund:{" "}
                    <span className="font-medium capitalize">{order.refundStatus}</span>
                    {order.refundStatus === "refunded"
                      ? " (credited to original payment method in 5–7 business days)"
                      : order.refundStatus === "pending"
                        ? " (our team is processing your refund)"
                        : ""}
                  </p>
                ) : null}
              </div>
            ) : null}

            <ul className="space-y-3">
              {items.map((item, i) => {
                const src = resolveImageUrl(item.image || "");
                return (
                  <li
                    key={`${item.productId || item.title}-${i}`}
                    className="flex flex-col gap-3 rounded-2xl border border-forest/10 bg-white/80 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-mist">
                        {src ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={src} alt="" className="h-full w-full object-cover" />
                        ) : null}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">{item.title || "Item"}</p>
                        <p className="text-sm text-ink-soft">
                          Qty {item.quantity || 1}
                          {item.variantLabel ? ` · ${item.variantLabel}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <p className="text-sm font-semibold text-ink">
                        {formatINR(
                          item.lineTotal ?? (item.unitSalePrice || 0) * (item.quantity || 1),
                        )}
                      </p>
                      {eligible ? (
                        <>
                          <button
                            type="button"
                            className="rounded-full border border-forest/20 px-3 py-1.5 text-xs font-semibold text-forest transition hover:bg-forest hover:text-white"
                            onClick={() => setModal({ type: "return", item })}
                          >
                            Return
                          </button>
                          <button
                            type="button"
                            className="rounded-full border border-brass/40 bg-brass/10 px-3 py-1.5 text-xs font-semibold text-forest-deep transition hover:bg-brass/25"
                            onClick={() => setModal({ type: "replace", item })}
                          >
                            Replace
                          </button>
                        </>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>

            {!eligible && order.status === "delivered" ? (
              <p className="text-xs leading-relaxed text-ink-soft">
                The in-app return window (7 days after delivery) has ended. Contact{" "}
                <a href="/contact" className="font-medium text-forest underline underline-offset-2">
                  support
                </a>{" "}
                if you still need help.
              </p>
            ) : null}
            {order.status !== "delivered" && order.status !== "cancelled" ? (
              <p className="text-xs leading-relaxed text-ink-soft">
                Need to cancel? Use <strong className="text-ink">Cancel order</strong> above anytime
                before delivery. Return and replace options appear after delivery.
              </p>
            ) : null}
          </div>
        ) : null}
      </article>

      {modal ? (
        <ReturnReplaceModal
          open
          type={modal.type}
          order={order}
          item={modal.item}
          token={token}
          onClose={() => setModal(null)}
          onSubmitted={onReturnSubmitted}
        />
      ) : null}

      {cancelOpen ? (
        <CancelOrderModal
          open
          order={order}
          token={token}
          onClose={() => setCancelOpen(false)}
          onCancelled={(updated, msg) => {
            onOrderCancelled?.(updated, msg);
          }}
        />
      ) : null}
    </>
  );
}
