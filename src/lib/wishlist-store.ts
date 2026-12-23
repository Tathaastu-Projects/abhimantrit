"use client";

import { create } from "zustand";
import { addToWishlist, getWishlist, removeFromWishlist } from "@/lib/api";
import { getGuestId } from "@/lib/auth-store";
import type { WishlistItem } from "@/types/product";

function wishlistProductId(item: WishlistItem): string {
  if (typeof item.productId === "string") return item.productId;
  if (item.productId && typeof item.productId === "object" && "_id" in item.productId) {
    return String(item.productId._id);
  }
  return String(item.product?._id || "");
}

type WishlistState = {
  ids: string[];
  /** Token the current `ids` were loaded for (null = guest). undefined = never loaded. */
  loadedFor: string | null | undefined;
  loading: Promise<void> | null;
  ensureLoaded: (token: string | null) => Promise<void>;
  reload: (token: string | null) => Promise<void>;
  /** Optimistic toggle; returns the new saved state (reverts on API failure). */
  toggle: (productId: string, token: string | null) => Promise<boolean>;
  remove: (productId: string, token: string | null) => Promise<void>;
};

/** One shared wishlist for all hearts + the header badge (avoids one fetch per product card). */
export const useWishlistStore = create<WishlistState>((set, get) => ({
  ids: [],
  loadedFor: undefined,
  loading: null,

  ensureLoaded: async (token) => {
    const state = get();
    if (state.loadedFor === token) return;
    if (state.loading) return state.loading;
    return get().reload(token);
  },

  reload: async (token) => {
    const run = (async () => {
      try {
        const items = await getWishlist({ token, guestId: getGuestId() });
        set({ ids: [...new Set(items.map(wishlistProductId).filter(Boolean))], loadedFor: token });
      } catch {
        set({ loadedFor: token });
      } finally {
        set({ loading: null });
      }
    })();
    set({ loading: run });
    return run;
  },

  toggle: async (productId, token) => {
    const wasSaved = get().ids.includes(productId);
    const next = !wasSaved;
    set((s) => ({
      ids: next ? [...s.ids, productId] : s.ids.filter((id) => id !== productId),
    }));
    try {
      const auth = { token, guestId: getGuestId() };
      if (next) await addToWishlist(productId, auth);
      else await removeFromWishlist(productId, auth);
      return next;
    } catch {
      set((s) => ({
        ids: wasSaved ? [...s.ids, productId] : s.ids.filter((id) => id !== productId),
      }));
      return wasSaved;
    }
  },

  remove: async (productId, token) => {
    await removeFromWishlist(productId, { token, guestId: getGuestId() });
    set((s) => ({ ids: s.ids.filter((id) => id !== productId) }));
  },
}));
