"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/lib/cart-store";
import { useAuthStore } from "@/lib/auth-store";
import { formatINR, resolveImageUrl } from "@/lib/format";
import { cn } from "@/lib/cn";
import { CartUpsell } from "@/components/cart/CartUpsell";
import { catalogContentId, trackBeginCheckout } from "@/lib/analytics";

/** Payment methods available at checkout (Easebuzz online payment). */
const PAYMENT_METHODS = [
  { label: "Credit Card", icon: <CreditCardIcon /> },
  { label: "Debit Card", icon: <DebitCardIcon /> },
  { label: "UPI", icon: <UpiIcon /> },
  { label: "NetBanking", icon: <BankIcon /> },
];

/**
 * Side cart stays open while shopping — page behind remains clickable
 * so users can keep adding products.
 */
export function MiniCartDrawer() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const drawerOpen = useCartStore((s) => s.drawerOpen);
  const closeDrawer = useCartStore((s) => s.closeDrawer);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);
  const subtotalFn = useCartStore((s) => s.subtotal);
  const customer = useAuthStore((s) => s.customer);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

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
  const itemCount = items.reduce((n, i) => n + i.qty, 0);

  /** Straight to checkout from the side cart (no /cart page in between). */
  function goCheckout() {
    trackBeginCheckout({
      value: subtotal,
      currency: "INR",
      content_ids: items.map((i) => catalogContentId(i) || i.productId),
      items: items.map((i) => ({
        item_id: catalogContentId(i) || i.productId,
        item_name: i.title,
        price: i.unitSalePrice,
        quantity: i.qty,
        item_variant: i.variantLabel || undefined,
      })),
    });
    closeDrawer();
    router.push("/checkout");
  }

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-0 z-[80] transition-[visibility] duration-300",
        drawerOpen ? "visible" : "invisible delay-300",
      )}
      aria-hidden={!drawerOpen}
    >
      <aside
        role="complementary"
        aria-label="Cart"
        className={cn(
          "pointer-events-auto absolute right-0 top-0 flex h-full w-full max-w-[24rem] flex-col bg-white shadow-[-8px_0_32px_rgba(0,0,0,0.18)] transition-transform duration-300 ease-out sm:max-w-[26rem]",
          drawerOpen ? "translate-x-0" : "translate-x-full",
        )}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 px-5 pb-3 pt-4">
          <h2 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink">Your Cart</h2>
          <div className="flex items-center gap-2">
            <Link
              href="/account"
              onClick={closeDrawer}
              className="rounded-md border border-forest px-3.5 py-1.5 text-[13px] font-semibold text-forest transition hover:bg-forest hover:text-white"
            >
              {customer ? "My Account" : "Login"}
            </Link>
            <button
              type="button"
              onClick={closeDrawer}
              className="rounded-full p-1.5 text-ink transition hover:bg-mist"
              aria-label="Close cart"
            >
              <CloseIcon />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {items.length === 0 ? (
            <div className="px-5 py-14 text-center text-sm text-ink-soft">
              Your cart is empty.
              <div className="mt-4">
                <Link
                  href="/shop"
                  onClick={closeDrawer}
                  className="btn btn-primary inline-flex px-5 text-xs"
                >
                  Continue shopping
                </Link>
              </div>
            </div>
          ) : (
            <>
              <ul className="border-t border-[var(--border)]">
                {items.map((item) => {
                  const href = item.slug ? `/product/${item.slug}` : "/shop";
                  return (
                    <li
                      key={`${item.productId}-${item.variantId || "base"}`}
                      className="flex gap-3 border-b border-[var(--border)] px-5 py-4"
                    >
                      <Link href={href} onClick={closeDrawer} className="shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={resolveImageUrl(item.image)}
                          alt={item.title}
                          className="h-[5.25rem] w-[5.25rem] rounded-md bg-mist object-cover"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={href}
                            onClick={closeDrawer}
                            className="line-clamp-3 text-[13px] font-semibold leading-snug text-ink hover:text-forest"
                          >
                            {item.title}
                          </Link>
                          <button
                            type="button"
                            className="shrink-0 rounded p-1 text-ink-soft transition hover:bg-sale/10 hover:text-sale"
                            aria-label={`Remove ${item.title}`}
                            onClick={() => removeItem(item.productId, item.variantId)}
                          >
                            <TrashIcon />
                          </button>
                        </div>
                        {item.variantLabel ? (
                          <p className="mt-0.5 text-[11px] text-ink-soft">{item.variantLabel}</p>
                        ) : null}

                        <div className="mt-2.5 flex items-center justify-between gap-3">
                          <div className="inline-flex items-center overflow-hidden rounded border border-[#c9ccd1] bg-white">
                            <button
                              type="button"
                              className="flex h-7 w-8 items-center justify-center text-ink transition hover:bg-mist"
                              aria-label={item.qty <= 1 ? "Remove item" : "Decrease quantity"}
                              // At qty 1, updateQty(…, 0) removes the item from the cart
                              onClick={() =>
                                updateQty(item.productId, item.variantId, item.qty - 1)
                              }
                            >
                              <span className="text-lg leading-none">−</span>
                            </button>
                            <span className="min-w-[2rem] text-center text-[13px] font-semibold tabular-nums text-ink">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              className="flex h-7 w-8 items-center justify-center text-ink transition hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40"
                              aria-label="Increase quantity"
                              disabled={item.qty >= (item.maxQty ?? 99)}
                              onClick={() =>
                                updateQty(item.productId, item.variantId, item.qty + 1)
                              }
                            >
                              <span className="text-lg leading-none">+</span>
                            </button>
                          </div>
                          <div className="text-right">
                            <p className="text-[15px] font-bold tabular-nums text-ink">
                              {formatINR(item.unitSalePrice * item.qty)}
                            </p>
                            {item.unitMrp > item.unitSalePrice ? (
                              <p className="text-[11px] tabular-nums text-ink-soft line-through">
                                {formatINR(item.unitMrp * item.qty)}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <CartUpsell currentSlug={items[0]?.slug} />

              <div className="flex justify-center px-5 pb-6 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    closeDrawer();
                    router.push("/shop");
                  }}
                  className="rounded-md border border-[#d86a00] px-6 py-2 text-[13px] font-bold text-[#d86a00] transition hover:bg-[#fff4e6]"
                >
                  Continue Shopping
                </button>
              </div>
            </>
          )}
        </div>

        {/* Footer: subtotal, checkout, payment methods */}
        {items.length ? (
          <div className="shrink-0 border-t border-[var(--border)] bg-white px-5 pb-3 pt-4 shadow-[0_-6px_16px_rgba(0,0,0,0.05)]">
            <div className="flex items-center justify-between text-ink">
              <span className="text-[15px] font-bold">
                Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})
              </span>
              <span className="text-[16px] font-bold tabular-nums">{formatINR(subtotal)}</span>
            </div>
            <button
              type="button"
              onClick={goCheckout}
              className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-md bg-forest text-[15px] font-semibold text-white transition hover:bg-forest/90"
            >
              <LockIcon />
              Checkout
            </button>

            <ul
              className="mt-3 grid grid-cols-4 gap-1.5"
              aria-label="Accepted payment methods"
            >
              {PAYMENT_METHODS.map((m) => (
                <li
                  key={m.label}
                  className="flex flex-col items-center justify-center gap-1 rounded-lg bg-[#eef0ff] px-1 py-1.5 text-[#3b3f8f]"
                >
                  {m.icon}
                  <span className="text-[10px] font-semibold leading-none text-ink">
                    {m.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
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
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M4 7h16M9 7V5h6v2M8 7l1 12h6l1-12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" strokeLinecap="round" />
    </svg>
  );
}

function CreditCardIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="3" y="5.5" width="18" height="13" rx="2.2" />
      <path d="M3 10h18M6.5 15h4" strokeLinecap="round" />
    </svg>
  );
}

function DebitCardIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="3" y="5.5" width="18" height="13" rx="2.2" />
      <path d="M3 9.5h18" strokeLinecap="round" />
      <circle cx="16.5" cy="14.5" r="1.6" />
    </svg>
  );
}

function UpiIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M8 4l-4 16M13 4l-4 16M9 12h9l-3 8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function BankIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M3 9.5 12 4l9 5.5M5 10v7M9.5 10v7M14.5 10v7M19 10v7M3.5 19.5h17" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
