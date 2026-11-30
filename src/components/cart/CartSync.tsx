"use client";

import { useEffect, useRef } from "react";
import { getCart, syncCart } from "@/lib/api";
import { getGuestId, useAuthStore } from "@/lib/auth-store";
import { mergeCartItems, useCartStore, type CartItem } from "@/lib/cart-store";

/**
 * - Logged-in users: cart is saved on the server and restored on any device after login.
 * - Guests: cart still syncs with X-Guest-Id for admin tracking.
 * - Cart stays until the user removes items or completes a purchase.
 */
export function CartSync() {
  const items = useCartStore((s) => s.items);
  const replaceItems = useCartStore((s) => s.replaceItems);
  const token = useAuthStore((s) => s.token);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ready = useRef(false);
  const restoring = useRef(false);
  const lastRestoredToken = useRef<string | null>(null);

  useEffect(() => {
    // Skip the first hydrate tick from zustand persist
    const boot = window.setTimeout(() => {
      ready.current = true;
    }, 400);
    return () => window.clearTimeout(boot);
  }, []);

  // On login (or refresh while logged in): pull account cart, merge with local, save back
  useEffect(() => {
    if (!token) {
      lastRestoredToken.current = null;
      return;
    }
    if (lastRestoredToken.current === token) return;

    let cancelled = false;
    (async () => {
      restoring.current = true;
      try {
        const res = await getCart({ token });
        if (cancelled) return;
        const remote = (res.data?.items || []) as CartItem[];
        const local = useCartStore.getState().items;
        const merged = mergeCartItems(local, remote);
        replaceItems(merged);
        lastRestoredToken.current = token;
        // Persist merged cart under this logged-in account
        await syncCart(merged, { token }).catch(() => undefined);
      } catch {
        // Keep local cart if server is unreachable
        lastRestoredToken.current = token;
      } finally {
        restoring.current = false;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, replaceItems]);

  // Push local cart changes to backend (logged-in or guest)
  useEffect(() => {
    if (!ready.current) return;
    if (restoring.current) return;
    if (timer.current) clearTimeout(timer.current);

    timer.current = setTimeout(() => {
      if (restoring.current) return;
      const guestId = getGuestId();
      if (!token && !guestId) return;
      void syncCart(items, { token, guestId }).catch(() => {
        /* network blips are fine — next cart change retries */
      });
    }, 500);

    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [items, token]);

  return null;
}
