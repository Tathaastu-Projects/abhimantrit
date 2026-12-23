"use client";

import { useEffect, useRef, useState } from "react";
import { catalogContentId, trackAddToWishlist } from "@/lib/analytics";
import { useAuthStore } from "@/lib/auth-store";
import { useWishlistStore } from "@/lib/wishlist-store";
import { flyToHeader } from "@/lib/fly-to-header";
import { cn } from "@/lib/cn";

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill={filled ? "#e11d48" : "none"}
      stroke={filled ? "#e11d48" : "currentColor"}
      strokeWidth="1.8"
      aria-hidden
    >
      <path
        d="M12 20s-7-4.5-7-10a4.2 4.2 0 0 1 7-3 4.2 4.2 0 0 1 7 3c0 5.5-7 10-7 10z"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function WishlistButton({
  productId,
  sku,
  slug,
  title,
  value,
}: {
  productId: string;
  sku?: string;
  slug?: string;
  title?: string;
  value?: number;
}) {
  const token = useAuthStore((s) => s.token);
  const saved = useWishlistStore((s) => s.ids.includes(productId));
  const ensureLoaded = useWishlistStore((s) => s.ensureLoaded);
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const [busy, setBusy] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    void ensureLoaded(token);
  }, [ensureLoaded, token]);

  async function toggle() {
    if (busy) return;
    const adding = !saved;
    if (adding) flyToHeader(buttonRef.current, "wishlist");
    setBusy(true);
    try {
      const nowSaved = await toggleWishlist(productId, token);
      if (adding && nowSaved) {
        const contentId = catalogContentId({ sku, slug, productId });
        trackAddToWishlist({
          content_ids: [contentId || productId],
          content_name: title,
          value,
          items: [{ item_id: contentId || productId, item_name: title || productId, price: value, quantity: 1 }],
        });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      disabled={busy}
      onClick={toggle}
      className={cn(
        "inline-flex h-10 w-10 items-center justify-center rounded-full border bg-white transition disabled:opacity-60",
        saved
          ? "border-[#e11d48]/50 bg-[#fff1f2]"
          : "border-[var(--border)] text-ink hover:border-forest/30 hover:text-forest",
      )}
      aria-pressed={saved}
      aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
      title={saved ? "Wishlisted" : "Add to wishlist"}
    >
      <HeartIcon filled={saved} />
    </button>
  );
}
