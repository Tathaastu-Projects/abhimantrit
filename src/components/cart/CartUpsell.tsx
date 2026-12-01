"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { StoreProduct } from "@/types/product";
import { getBoughtTogetherProducts, getRelatedProducts } from "@/lib/api";
import { formatINR, productHref, resolveImageUrl } from "@/lib/format";
import { useCartStore } from "@/lib/cart-store";

/** Lightweight upsell strip inside the mini cart drawer. */
export function CartUpsell({ currentSlug }: { currentSlug?: string | null }) {
  const [products, setProducts] = useState<StoreProduct[]>([]);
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
      const bought = await getBoughtTogetherProducts(currentSlug, 4);
      const list =
        bought.length > 0 ? bought : await getRelatedProducts(currentSlug, 4);
      if (!cancelled) {
        setProducts(list.filter((p) => !inCart.has(p._id)).slice(0, 3));
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [currentSlug, cartIdKey]);

  if (!products.length) return null;

  return (
    <div className="border-t border-[var(--border)] px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
        Bought together
      </p>
      <ul className="mt-2 space-y-2">
        {products.map((product) => {
          const sale = product.effectiveSalePrice ?? product.salePrice;
          const mrp = product.effectiveMrp ?? product.mrp;
          const img = product.images?.find((i) => i.isPrimary)?.url || product.images?.[0]?.url;
          return (
            <li key={product._id} className="flex items-center gap-2.5">
              <Link href={productHref(product)} className="shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveImageUrl(img || "")}
                  alt=""
                  className="h-12 w-12 rounded-md object-cover ring-1 ring-black/[0.06]"
                />
              </Link>
              <div className="min-w-0 flex-1">
                <Link
                  href={productHref(product)}
                  className="line-clamp-2 text-[12px] font-medium leading-snug text-ink hover:text-forest"
                >
                  {product.title}
                </Link>
                <p className="text-[12px] font-semibold text-[var(--sale)]">{formatINR(sale)}</p>
              </div>
              <button
                type="button"
                className="shrink-0 rounded-full border border-forest px-2.5 py-1 text-[11px] font-semibold text-forest"
                onClick={() =>
                  addItem({
                    productId: product._id,
                    slug: product.slug,
                    title: product.title,
                    image: resolveImageUrl(img || ""),
                    variantId: null,
                    unitSalePrice: sale,
                    unitMrp: mrp,
                    qty: 1,
                    maxQty: product.effectiveStock ?? product.quantity ?? 99,
                  })
                }
              >
                Add
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] text-ink-soft">Offers appear here when available.</p>
    </div>
  );
}
