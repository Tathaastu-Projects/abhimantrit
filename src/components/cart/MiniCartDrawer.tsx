"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCartStore } from "@/lib/cart-store";
import { formatINR, resolveImageUrl } from "@/lib/format";
import { cn } from "@/lib/cn";

export function MiniCartDrawer() {
  const items = useCartStore((s) => s.items);
  const drawerOpen = useCartStore((s) => s.drawerOpen);
  const closeDrawer = useCartStore((s) => s.closeDrawer);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);
  const subtotalFn = useCartStore((s) => s.subtotal);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  useEffect(() => {
    if (!drawerOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeDrawer();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, closeDrawer]);

  if (!mounted) return null;

  const subtotal = subtotalFn();
  const freeDelivery = subtotal >= 999;

  return (
    <div
      className={cn(
        "fixed inset-0 z-[80] transition-[visibility] duration-300",
        drawerOpen ? "visible" : "invisible delay-300",
      )}
      aria-hidden={!drawerOpen}
    >
      <button
        type="button"
        className={cn(
          "absolute inset-0 bg-black/40 transition-opacity duration-300",
          drawerOpen ? "opacity-100" : "opacity-0",
        )}
        aria-label="Close cart"
        onClick={closeDrawer}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Cart"
        className={cn(
          "absolute right-0 top-0 flex h-full w-full max-w-[22rem] flex-col bg-white shadow-[-8px_0_32px_rgba(0,0,0,0.18)] transition-transform duration-300 ease-out sm:max-w-[24rem]",
          drawerOpen ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm text-ink">
              Subtotal{" "}
              <span className="text-base font-bold text-[var(--sale)]">{formatINR(subtotal)}</span>
            </p>
            {items.length ? (
              <p className="mt-1 text-[12px] leading-snug text-[#1f6b3a]">
                {freeDelivery ? (
                  <>
                    Your order is eligible for <strong>FREE Delivery</strong>. Select this option at
                    checkout.
                  </>
                ) : (
                  <>
                    Add {formatINR(Math.max(0, 999 - subtotal))} more for{" "}
                    <strong>FREE Delivery</strong>.
                  </>
                )}
              </p>
            ) : (
              <p className="mt-1 text-[12px] text-ink-soft">Your cart is empty.</p>
            )}
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="rounded-full p-1.5 text-ink-soft transition hover:bg-mist hover:text-ink"
            aria-label="Close"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="border-b border-[var(--border)] px-4 py-3">
          <Link
            href="/cart"
            onClick={closeDrawer}
            className="flex h-10 w-full items-center justify-center rounded-full border border-ink/20 bg-white text-sm font-semibold text-ink shadow-sm transition hover:bg-[#faf8f5]"
          >
            Go to Cart
          </Link>
        </div>

        <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {items.length === 0 ? (
            <li className="px-4 py-10 text-center text-sm text-ink-soft">
              Explore the shop and add a piece.
              <div className="mt-4">
                <Link
                  href="/shop"
                  onClick={closeDrawer}
                  className="btn btn-primary inline-flex px-5 text-xs"
                >
                  Continue shopping
                </Link>
              </div>
            </li>
          ) : (
            items.map((item) => (
              <li
                key={`${item.productId}-${item.variantId || "base"}`}
                className="flex gap-3 border-b border-[var(--border)] px-4 py-3"
              >
                <Link
                  href={item.slug ? `/product/${item.slug}` : "/shop"}
                  onClick={closeDrawer}
                  className="shrink-0"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolveImageUrl(item.image)}
                    alt={item.title}
                    className="h-[4.5rem] w-[4.5rem] rounded-md object-cover ring-1 ring-black/[0.06]"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ink">{formatINR(item.unitSalePrice)}</p>
                  <Link
                    href={item.slug ? `/product/${item.slug}` : "/shop"}
                    onClick={closeDrawer}
                    className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-ink-soft hover:text-forest"
                  >
                    {item.title}
                  </Link>
                  {item.variantLabel ? (
                    <p className="mt-0.5 text-[11px] text-ink-soft">{item.variantLabel}</p>
                  ) : null}

                  <div className="mt-2 inline-flex items-center overflow-hidden rounded-full border border-[#d4a017] bg-white shadow-sm">
                    <button
                      type="button"
                      className="flex h-8 w-8 items-center justify-center text-ink transition hover:bg-[#fff8e8]"
                      aria-label={item.qty <= 1 ? "Remove item" : "Decrease quantity"}
                      onClick={() =>
                        item.qty <= 1
                          ? removeItem(item.productId, item.variantId)
                          : updateQty(item.productId, item.variantId, item.qty - 1)
                      }
                    >
                      {item.qty <= 1 ? <TrashIcon /> : <span className="text-base leading-none">−</span>}
                    </button>
                    <span className="min-w-[1.75rem] text-center text-sm font-semibold tabular-nums text-ink">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      className="flex h-8 w-8 items-center justify-center text-ink transition hover:bg-[#fff8e8] disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Increase quantity"
                      disabled={item.qty >= (item.maxQty ?? 99)}
                      onClick={() => updateQty(item.productId, item.variantId, item.qty + 1)}
                    >
                      <span className="text-base leading-none">+</span>
                    </button>
                  </div>
                </div>
              </li>
            ))
          )}
        </ul>
      </aside>
    </div>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M4 7h16M9 7V5h6v2M8 7l1 12h6l1-12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
