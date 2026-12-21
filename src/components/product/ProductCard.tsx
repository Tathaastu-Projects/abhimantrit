"use client";

import Link from "next/link";
import { useState } from "react";
import type { StoreProduct } from "@/types/product";
import {
  hoverLines,
  primaryImage,
  productHref,
  productUrlKey,
  resolveImageUrl,
} from "@/lib/format";
import { PriceBlock } from "@/components/product/PriceBlock";
import { useCartStore } from "@/lib/cart-store";
import { cn } from "@/lib/cn";

function useCartLine(productId: string) {
  return useCartStore((s) => s.items.find((i) => i.productId === productId) || null);
}

function DetailIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 8.5v4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="12" cy="15.8" r="0.8" fill="currentColor" />
    </svg>
  );
}

function StarRow({ avg, count }: { avg?: number; count?: number }) {
  const rating = Math.max(0, Math.min(5, Number(avg || 0)));
  const filled = count && count > 0 ? Math.round(rating) : 5;
  const empty = 5 - filled;
  const showScore = count && count > 0;

  return (
    <p className="stars" aria-label={showScore ? `${rating} out of 5` : "Product rating"}>
      <span>{"★".repeat(filled)}</span>
      {empty > 0 ? <span className="stars__empty">{"★".repeat(empty)}</span> : null}
      {showScore ? (
        <span className="stars__score">
          {rating.toFixed(1)}
          {count ? ` · ${count}` : ""}
        </span>
      ) : null}
    </p>
  );
}

function QtyStepper({
  qty,
  maxQty,
  onMinus,
  onPlus,
  className,
}: {
  qty: number;
  maxQty: number;
  onMinus: (event: React.MouseEvent) => void;
  onPlus: (event: React.MouseEvent) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "btn btn-primary flex w-full items-center justify-between gap-1 px-1.5",
        className,
      )}
      role="group"
      aria-label="Cart quantity"
    >
      <button
        type="button"
        onClick={onMinus}
        className="flex h-8 w-8 items-center justify-center rounded-full text-lg leading-none transition hover:bg-white/15"
        aria-label="Decrease quantity"
      >
        −
      </button>
      <span className="min-w-[1.5rem] text-center text-sm font-semibold tabular-nums">{qty}</span>
      <button
        type="button"
        onClick={onPlus}
        disabled={qty >= maxQty}
        className="flex h-8 w-8 items-center justify-center rounded-full text-lg leading-none transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="Increase quantity"
      >
        +
      </button>
    </div>
  );
}

export function ProductCard({
  product,
  tone = "default",
}: {
  product: StoreProduct;
  tone?: "default" | "premium";
}) {
  const addItem = useCartStore((s) => s.addItem);
  const updateQty = useCartStore((s) => s.updateQty);
  const cartLine = useCartLine(product._id);
  const inCart = Boolean(cartLine);
  const qty = cartLine?.qty || 0;
  const img = primaryImage(product.images);
  const fullImg = resolveImageUrl(
    product.images?.find((i) => i.isPrimary)?.url || product.images?.[0]?.url || "",
  );
  const [imgSrc, setImgSrc] = useState(img.url);
  const [triedFull, setTriedFull] = useState(false);
  const sale = product.effectiveSalePrice ?? product.salePrice;
  const mrp = product.effectiveMrp ?? product.mrp;
  const discount = product.effectiveDiscountPercent ?? product.discountPercent;
  const stock = product.effectiveStock ?? product.totalStock ?? product.quantity;
  const activeVariants = (product.variants || []).filter((v) => v.isActive);
  const variant = activeVariants[0];
  const variantId = cartLine?.variantId ?? variant?._id ?? null;
  const maxQty = cartLine?.maxQty ?? variant?.quantity ?? stock ?? 99;

  function quickAdd(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (stock <= 0 || inCart) return;
    addItem({
      productId: product._id,
      slug: productUrlKey(product),
      title: product.title,
      image: img.url,
      sku: variant?.sku || product.sku,
      variantId: variant?._id || null,
      variantLabel: variant?.label,
      unitSalePrice: variant?.salePrice || sale,
      unitMrp: variant?.mrp || mrp,
      maxQty: variant?.quantity || stock,
      qty: 1,
    });
  }

  function bumpQty(event: React.MouseEvent, next: number) {
    event.preventDefault();
    event.stopPropagation();
    updateQty(product._id, variantId, next);
  }

  const cta =
    stock <= 0 ? (
      <button type="button" disabled className="btn w-full cursor-not-allowed bg-stone-200 text-ink-soft">
        Out of stock
      </button>
    ) : inCart ? (
      <QtyStepper
        qty={qty}
        maxQty={maxQty}
        onMinus={(e) => bumpQty(e, qty - 1)}
        onPlus={(e) => bumpQty(e, qty + 1)}
      />
    ) : (
      <button type="button" onClick={quickAdd} className="btn btn-primary w-full">
        Add To Cart
      </button>
    );

  const details = hoverLines(product);
  const bagLabel = stock <= 0 ? "Out of stock" : "Add to bag";

  return (
    <article className={cn("product-card", tone === "premium" && "product-card--premium")}>
      <div className="product-card__media">
        <Link href={productHref(product)} className="absolute inset-0 z-[1]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imgSrc}
            alt={img.alt || product.title}
            className="product-card__img"
            loading="lazy"
            decoding="async"
            onError={() => {
              if (!triedFull && fullImg && imgSrc !== fullImg) {
                setTriedFull(true);
                setImgSrc(fullImg);
                return;
              }
              setImgSrc("/placeholder-product.svg");
            }}
          />
        </Link>
        {discount && discount > 0 ? (
          <div className="product-card__flag" aria-label={`${discount}% off`}>
            <div className="product-card__flag-ribbon">
              <span className="product-card__flag-box">
                <span className="product-card__flag-pct">{discount}%</span>
                <span className="product-card__flag-off">OFF</span>
              </span>
              <span className="product-card__flag-sale">SALE</span>
            </div>
          </div>
        ) : null}
        <div className="product-card__badges">
          {product.isBestSeller ? (
            <span className="product-card__badge product-card__badge--dark">Best seller</span>
          ) : null}
          {!product.isBestSeller && product.isFeatured ? (
            <span className="product-card__badge product-card__badge--dark">Featured</span>
          ) : null}
          {!product.isBestSeller && !product.isFeatured && product.isNewArrival ? (
            <span className="product-card__badge product-card__badge--dark">New</span>
          ) : null}
        </div>
        {details.length ? (
          <aside className="product-card__details" aria-hidden>
            {details.map((label) => (
              <p key={label} className="product-card__detail">
                <span className="product-card__detail-icon" aria-hidden>
                  <DetailIcon />
                </span>
                {label}
              </p>
            ))}
          </aside>
        ) : null}
        {inCart ? (
          <div
            className="product-card__bag product-card__bag--qty z-[2]"
            style={{ color: "#ffffff" }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            <button
              type="button"
              aria-label="Decrease quantity"
              className="px-1 text-base leading-none"
              onClick={(e) => bumpQty(e, qty - 1)}
            >
              −
            </button>
            <span className="min-w-[1.25rem] text-center text-xs font-semibold tabular-nums">{qty}</span>
            <button
              type="button"
              aria-label="Increase quantity"
              className="px-1 text-base leading-none disabled:opacity-40"
              disabled={qty >= maxQty}
              onClick={(e) => bumpQty(e, qty + 1)}
            >
              +
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="product-card__bag"
            style={{ color: "#ffffff" }}
            onClick={quickAdd}
            disabled={stock <= 0}
          >
            {bagLabel}
          </button>
        )}
      </div>

      <div className="product-card__body">
        <Link href={productHref(product)} className="product-card__title">
          {product.title}
        </Link>
        <div className="product-card__meta">
          <StarRow avg={product.ratingAvg} count={product.ratingCount} />
          <PriceBlock mrp={mrp} salePrice={sale} discount={discount} size="sm" />
        </div>
        <div className="product-card__cta">{cta}</div>
      </div>
    </article>
  );
}
