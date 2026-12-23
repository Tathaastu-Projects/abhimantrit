"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { catalogContentId, trackAddToCart } from "@/lib/analytics";
import { flyToHeader } from "@/lib/fly-to-header";

const CART_FLY_SVG =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0f3d2e" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5.6 8.2h12.8l-1 11.1a1.4 1.4 0 0 1-1.4 1.3H8a1.4 1.4 0 0 1-1.4-1.3l-1-11.1z" fill="#0f3d2e" fill-opacity="0.2"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/></svg>';

export type CartItem = {
  productId: string;
  slug: string;
  title: string;
  image: string;
  sku?: string;
  variantId?: string | null;
  variantLabel?: string;
  unitSalePrice: number;
  unitMrp: number;
  qty: number;
  maxQty?: number;
};

type CartState = {
  items: CartItem[];
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: Omit<CartItem, "qty"> & { qty?: number }) => void;
  removeItem: (productId: string, variantId?: string | null) => void;
  updateQty: (productId: string, variantId: string | null | undefined, qty: number) => void;
  /** Replace whole cart (used when restoring from server after login). */
  replaceItems: (items: CartItem[]) => void;
  clear: () => void;
  count: () => number;
  subtotal: () => number;
  /** True if this product (any variant) is already in the cart */
  hasProduct: (productId: string) => boolean;
  /** True if this product + variant line is already in the cart */
  hasItem: (productId: string, variantId?: string | null) => boolean;
};

function sameLine(a: CartItem, productId: string, variantId?: string | null) {
  return a.productId === productId && (a.variantId || null) === (variantId || null);
}

function lineKey(item: { productId: string; variantId?: string | null }) {
  return `${item.productId}::${item.variantId || ""}`;
}

/** Phones stay on the page after add-to-cart. The drawer covers the screen, so it opens only from the cart icon. */
function openCartDrawerOnAdd() {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(min-width: 768px)").matches;
}

/** Merge local + server cart lines (same product/variant → higher qty wins). */
export function mergeCartItems(local: CartItem[], remote: CartItem[]): CartItem[] {
  const map = new Map<string, CartItem>();
  for (const item of remote) {
    if (!item?.productId) continue;
    map.set(lineKey(item), {
      ...item,
      variantId: item.variantId || null,
      qty: Math.max(1, Math.min(99, Number(item.qty) || 1)),
      maxQty: Number(item.maxQty) || 99,
    });
  }
  for (const item of local) {
    if (!item?.productId) continue;
    const key = lineKey(item);
    const existing = map.get(key);
    if (!existing) {
      map.set(key, { ...item, variantId: item.variantId || null });
      continue;
    }
    const maxQty = item.maxQty ?? existing.maxQty ?? 99;
    map.set(key, {
      ...existing,
      ...item,
      variantId: item.variantId || existing.variantId || null,
      qty: Math.min(Math.max(existing.qty, item.qty), maxQty),
      maxQty,
    });
  }
  return [...map.values()];
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      drawerOpen: false,
      openDrawer: () => set({ drawerOpen: true }),
      closeDrawer: () => set({ drawerOpen: false }),
      addItem: (item) => {
        const qty = item.qty ?? 1;
        const showDrawer = openCartDrawerOnAdd();
        let added = false;
        set((state) => {
          const existing = state.items.find((i) =>
            sameLine(i, item.productId, item.variantId),
          );
          const drawerOpen = showDrawer || state.drawerOpen;
          // Already in cart — desktop still opens the side cart so the shopper can review
          if (existing) {
            return { items: state.items, drawerOpen };
          }
          added = true;
          return {
            drawerOpen,
            items: [
              ...state.items,
              {
                ...item,
                qty: Math.min(qty, item.maxQty ?? 99),
              },
            ],
          };
        });
        if (added && !showDrawer && typeof document !== "undefined") {
          const source = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          flyToHeader(source, "cart", CART_FLY_SVG);
        }
        if (added) {
          const quantity = Math.min(qty, item.maxQty ?? 99);
          const price = item.unitSalePrice || 0;
          const contentId = catalogContentId(item);
          trackAddToCart({
            value: price * quantity,
            currency: "INR",
            content_ids: contentId ? [contentId] : [item.productId],
            content_name: item.title,
            items: [
              {
                item_id: contentId || item.productId,
                item_name: item.title,
                price,
                quantity,
                item_variant: item.variantLabel || undefined,
              },
            ],
          });
        }
      },
      removeItem: (productId, variantId) => {
        set((state) => ({
          items: state.items.filter((i) => !sameLine(i, productId, variantId)),
        }));
      },
      updateQty: (productId, variantId, qty) => {
        if (qty <= 0) {
          get().removeItem(productId, variantId);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            sameLine(i, productId, variantId)
              ? { ...i, qty: Math.min(qty, i.maxQty ?? 99) }
              : i,
          ),
        }));
      },
      replaceItems: (items) =>
        set({
          items: (items || [])
            .filter((i) => i?.productId && i?.title)
            .map((i) => ({
              ...i,
              variantId: i.variantId || null,
              qty: Math.max(1, Math.min(99, Number(i.qty) || 1)),
              maxQty: Number(i.maxQty) || 99,
            })),
        }),
      clear: () => set({ items: [] }),
      count: () => get().items.reduce((sum, i) => sum + i.qty, 0),
      subtotal: () =>
        get().items.reduce((sum, i) => sum + i.unitSalePrice * i.qty, 0),
      hasProduct: (productId) => get().items.some((i) => i.productId === productId),
      hasItem: (productId, variantId) =>
        get().items.some((i) => sameLine(i, productId, variantId)),
    }),
    {
      name: "tathaastu-cart-v1",
      partialize: (state) => ({ items: state.items }),
    },
  ),
);
