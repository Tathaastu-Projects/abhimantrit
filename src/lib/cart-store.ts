"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { trackAddToCart } from "@/lib/analytics";

export type CartItem = {
  productId: string;
  slug: string;
  title: string;
  image: string;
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

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      drawerOpen: false,
      openDrawer: () => set({ drawerOpen: true }),
      closeDrawer: () => set({ drawerOpen: false }),
      addItem: (item) => {
        const qty = item.qty ?? 1;
        let added = false;
        set((state) => {
          const existing = state.items.find((i) =>
            sameLine(i, item.productId, item.variantId),
          );
          // Already in cart — still open side cart so shopper can review
          if (existing) {
            return { items: state.items, drawerOpen: true };
          }
          added = true;
          return {
            drawerOpen: true,
            items: [
              ...state.items,
              {
                ...item,
                qty: Math.min(qty, item.maxQty ?? 99),
              },
            ],
          };
        });
        if (added) {
          const quantity = Math.min(qty, item.maxQty ?? 99);
          const price = item.unitSalePrice || 0;
          trackAddToCart({
            value: price * quantity,
            currency: "INR",
            content_ids: [item.productId],
            content_name: item.title,
            items: [
              {
                item_id: item.productId,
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
