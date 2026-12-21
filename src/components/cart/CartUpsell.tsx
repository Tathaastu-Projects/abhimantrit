"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { StoreProduct } from "@/types/product";
import { getBoughtTogetherProducts, getRelatedProducts } from "@/lib/api";
import { formatINR, productHref, resolveImageUrl } from "@/lib/format";
import { useCartStore } from "@/lib/cart-store";

/** "You may also like" — one suggestion at a time with prev / next arrows (mini cart). */
export function CartUpsell({ currentSlug }: { currentSlug?: string | null }) {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [index, setIndex] = useState(0);
  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const cartIdKey = items.map((i) => i.productId).join(",");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!currentSlug) {
        setProducts([]);
        return;
      }
      const inCart = new Set(cartIdKey.split(",").filter(Boolean));
      const bought = await getBoughtTogetherProducts(currentSlug, 6);
      const list = bought.length > 0 ? bought : await getRelatedProducts(currentSlug, 6);
      if (!cancelled) {
        setProducts(list.filter((p) => !inCart.has(p._id)).slice(0, 6));
        setIndex(0);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [currentSlug, cartIdKey]);

  if (!products.length) return null;

  const product = products[index % products.length];
  const sale = product.effectiveSalePrice ?? product.salePrice;
  const mrp = product.effectiveMrp ?? product.mrp;
  const img = product.images?.find((i) => i.isPrimary)?.url || product.images?.[0]?.url;
  const many = products.length > 1;
  const go = (delta: number) =>
    setIndex((i) => (i + delta + products.length) % products.length);

  return (
    <section className="px-5 py-5" aria-label="You may also like">
      <p className="text-center text-[13px] font-semibold text-ink">You may also like</p>
      <div className="mt-3 flex items-center gap-2">
        {many ? (
          <button
            type="button"
            onClick={() => go(-1)}
            className="shrink-0 rounded-full p-1.5 text-ink transition hover:bg-mist"
            aria-label="Previous suggestion"
          >
            <ArrowIcon dir="left" />
          </button>
        ) : null}

        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Link href={productHref(product)} className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolveImageUrl(img || "")}
              alt={product.title}
              className="h-20 w-20 rounded-md bg-mist object-cover"
            />
          </Link>
          <div className="min-w-0 flex-1">
            <Link
              href={productHref(product)}
              className="line-clamp-3 text-[13px] font-semibold leading-snug text-ink hover:text-forest"
            >
              {product.title}
            </Link>
            <button
              type="button"
              className="mt-2 flex h-9 w-full items-center justify-center gap-2 rounded-md border border-forest text-[13px] text-forest transition hover:bg-forest hover:text-white"
              onClick={() =>
                addItem({
                  productId: product._id,
                  slug: product.slug,
                  title: product.title,
                  image: resolveImageUrl(img || ""),
                  sku: product.sku,
                  variantId: null,
                  unitSalePrice: sale,
                  unitMrp: mrp,
                  qty: 1,
                  maxQty: product.effectiveStock ?? product.quantity ?? 99,
                })
              }
            >
              <span>Add</span>
              <span className="font-semibold tabular-nums">{formatINR(sale)}</span>
            </button>
          </div>
        </div>

        {many ? (
          <button
            type="button"
            onClick={() => go(1)}
            className="shrink-0 rounded-full p-1.5 text-ink transition hover:bg-mist"
            aria-label="Next suggestion"
          >
            <ArrowIcon dir="right" />
          </button>
        ) : null}
      </div>
    </section>
  );
}

function ArrowIcon({ dir }: { dir: "left" | "right" }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden>
      <path
        d={dir === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
