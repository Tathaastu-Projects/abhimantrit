"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import type { StoreProduct } from "@/types/product";
import { discountPercent, formatINR, hoverLines, primaryImage, productHref, resolveImageUrl } from "@/lib/format";
import { useCartStore } from "@/lib/cart-store";
import { CardScroller } from "@/components/home/CardScroller";

const SIGNS = [
  { slug: "aries", english: "Aries", hindi: "मेष", name: "Mesh" },
  { slug: "taurus", english: "Taurus", hindi: "वृषभ", name: "Vrishabha" },
  { slug: "gemini", english: "Gemini", hindi: "मिथुन", name: "Mithun" },
  { slug: "cancer", english: "Cancer", hindi: "कर्क", name: "Karka" },
  { slug: "leo", english: "Leo", hindi: "सिंह", name: "Simha" },
  { slug: "virgo", english: "Virgo", hindi: "कन्या", name: "Kanya" },
  { slug: "libra", english: "Libra", hindi: "तुला", name: "Tula" },
  { slug: "scorpio", english: "Scorpio", hindi: "वृश्चिक", name: "Vrishchik" },
  { slug: "sagittarius", english: "Sagittarius", hindi: "धनु", name: "Dhanu" },
  { slug: "capricorn", english: "Capricorn", hindi: "मकर", name: "Makar" },
  { slug: "aquarius", english: "Aquarius", hindi: "कुम्भ", name: "Kumbh" },
  { slug: "pisces", english: "Pisces", hindi: "मीन", name: "Meen" },
] as const;

function signOf(product: StoreProduct) {
  const title = String(product.title || "");
  const zodiac = String(product.attributes?.zodiac || "");
  const blob = `${title} ${zodiac}`.toLowerCase();
  return SIGNS.find(
    (sign) =>
      title.includes(sign.hindi) ||
      blob.includes(`(${sign.english.toLowerCase()}`) ||
      blob.includes(sign.english.toLowerCase()) ||
      blob.includes(sign.name.toLowerCase()) ||
      blob.includes(sign.slug),
  );
}

export function HoverDetails({ labels }: { labels: string[] }) {
  if (!labels.length) return null;
  return (
    <aside className="product-card__details" aria-hidden>
      {labels.map((label) => (
        <p key={label} className="product-card__detail">
          <span className="product-card__detail-icon" aria-hidden>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="1.6" />
              <path d="M12 8.5v4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="12" cy="15.8" r="0.8" fill="currentColor" />
            </svg>
          </span>
          {label}
        </p>
      ))}
    </aside>
  );
}

export function CartQtyBar({
  qty,
  maxQty,
  onMinus,
  onPlus,
}: {
  qty: number;
  maxQty: number;
  onMinus: (event: MouseEvent<HTMLButtonElement>) => void;
  onPlus: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <div
      className="btn btn-primary flex w-full items-center justify-between gap-1 px-1.5"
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

export function BagButton({
  href,
  label,
  onClick,
  disabled,
}: {
  href?: string;
  label: string;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
}) {
  if (href) {
    return (
      <Link href={href} className="product-card__bag" style={{ color: "#ffffff" }}>
        {label}
      </Link>
    );
  }
  return (
    <button type="button" className="product-card__bag" style={{ color: "#ffffff" }} onClick={onClick} disabled={disabled}>
      {label}
    </button>
  );
}

function stonesOf(title: string) {
  const parts = title.split(/\s[–—-]\s/);
  return parts.length > 1 ? parts.slice(1).join(" · ") : "";
}

function pickOnePerSign(products: StoreProduct[]) {
  const chosen = new Map<(typeof SIGNS)[number]["slug"], StoreProduct>();
  for (const product of products) {
    const sign = signOf(product);
    if (!sign || chosen.has(sign.slug)) continue;
    chosen.set(sign.slug, product);
  }
  return chosen;
}

export type RashiLogoItem = {
  id: string;
  logo?: string;
  effectiveLogo?: string;
};

export function RashiBracelets({
  products,
  logos,
}: {
  products: StoreProduct[];
  logos?: RashiLogoItem[];
}) {
  const bySign = pickOnePerSign(products || []);
  const logoById = new Map(
    (logos || []).map((item) => [item.id, item.logo || item.effectiveLogo || ""]),
  );

  // Always show the 12-sign strip (even if some signs have no product yet)
  return (
    <section id="rashi-bracelets" className="w-full bg-[#fbf8f4] pt-3 pb-6 md:pt-4 md:pb-8">
      <div className="px-5 md:px-8 xl:px-10">
        <h2 className="font-display text-[1.7rem] font-semibold tracking-[-0.02em] text-[#1c1c1c] md:text-[2rem]">
          Rashi Bracelets Collection
        </h2>
      </div>

      <CardScroller className="flex gap-4 overflow-x-auto px-5 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] md:gap-5 md:px-8 xl:px-10 [&::-webkit-scrollbar]:hidden">
        {SIGNS.map((sign) => (
          <RashiCard
            key={sign.slug}
            sign={sign}
            product={bySign.get(sign.slug) || null}
            logoSrc={logoById.get(sign.slug) || ""}
          />
        ))}
      </CardScroller>
    </section>
  );
}

function RashiCard({
  sign,
  product,
  logoSrc,
}: {
  sign: (typeof SIGNS)[number];
  product: StoreProduct | null;
  logoSrc?: string;
}) {
  const addItem = useCartStore((s) => s.addItem);
  const updateQty = useCartStore((s) => s.updateQty);
  const cartLine = useCartStore((s) =>
    product ? s.items.find((i) => i.productId === product._id) || null : null,
  );
  const inCart = Boolean(cartLine);
  const qty = cartLine?.qty || 0;
  const shopHref = `/shop?zodiac=${encodeURIComponent(sign.english)}`;
  const zodiacIcon = resolveImageUrl(
    logoSrc || `/uploads/zodiac/${sign.slug}-cut.webp`,
  );

  if (!product) {
    return (
      <article className="flex w-[calc(50%-0.5rem)] shrink-0 flex-col rounded-2xl border border-black/[0.06] bg-white p-3 shadow-[0_8px_24px_rgba(28,28,28,0.05)] sm:w-[calc(33.333%-0.67rem)] md:w-[calc(25%-0.9rem)] lg:w-[calc(20%-1rem)]">
        <div className="flex items-center gap-2.5 px-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={zodiacIcon}
            alt=""
            className="h-9 w-9 object-contain"
            onError={(event) => {
              event.currentTarget.style.visibility = "hidden";
            }}
          />
          <div className="min-w-0">
            <p className="truncate font-display text-[0.95rem] font-semibold text-[#1c1c1c]">
              {sign.name} ({sign.english})
            </p>
            <p className="text-[11px] text-[#8a8580]">Rashi Crystal Bracelet</p>
          </div>
        </div>

        <Link href={shopHref} className="relative mt-3 block overflow-hidden rounded-xl bg-[#f6f3ee]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={zodiacIcon}
            alt={`${sign.name} (${sign.english})`}
            className="block aspect-square w-full object-contain object-center p-8"
            onError={(event) => {
              event.currentTarget.style.visibility = "hidden";
            }}
          />
        </Link>

        <Link
          href={shopHref}
          className="mt-3 line-clamp-2 px-1 text-[13px] font-medium leading-snug text-[#1c1c1c]"
        >
          Shop {sign.name} ({sign.english}) bracelet
        </Link>

        <div className="card-hover__cta mt-auto pt-2">
          <Link href={shopHref} className="btn btn-primary w-full text-center">
            View Collection
          </Link>
        </div>
      </article>
    );
  }

  const img = primaryImage(product.images);
  const sale = product.effectiveSalePrice ?? product.salePrice;
  const mrp = product.effectiveMrp ?? product.mrp;
  const off = product.effectiveDiscountPercent ?? product.discountPercent ?? discountPercent(mrp, sale);
  const stock = product.effectiveStock ?? product.totalStock ?? product.quantity;
  const activeVariant = (product.variants || []).find((variant) => variant.isActive);
  const stones = stonesOf(product.title);
  const intention = product.intentions?.[0];
  const rating = product.ratingCount ? product.ratingAvg : undefined;
  const details = hoverLines(product);
  const bagLabel = stock <= 0 ? "Out of stock" : "Add to bag";
  const variantId = cartLine?.variantId ?? activeVariant?._id ?? null;
  const maxQty = cartLine?.maxQty ?? activeVariant?.quantity ?? stock ?? 99;

  function add(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (stock <= 0 || inCart) return;
    addItem({
      productId: product!._id,
      slug: product!.slug,
      title: product!.title,
      image: img.url,
      sku: activeVariant?.sku || product!.sku,
      variantId: activeVariant?._id || null,
      variantLabel: activeVariant?.label,
      unitSalePrice: activeVariant?.salePrice || sale,
      unitMrp: activeVariant?.mrp || mrp,
      maxQty: activeVariant?.quantity || stock,
      qty: 1,
    });
  }

  function bumpQty(event: React.MouseEvent, next: number) {
    event.preventDefault();
    event.stopPropagation();
    updateQty(product!._id, variantId, next);
  }

  return (
    <article className="flex w-[calc(50%-0.5rem)] shrink-0 flex-col rounded-2xl border border-black/[0.06] bg-white p-3 shadow-[0_8px_24px_rgba(28,28,28,0.05)] sm:w-[calc(33.333%-0.67rem)] md:w-[calc(25%-0.9rem)] lg:w-[calc(20%-1rem)]">
      <div className="flex items-center gap-2.5 px-1">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={zodiacIcon}
          alt=""
          className="h-9 w-9 object-contain"
          onError={(event) => {
            event.currentTarget.style.visibility = "hidden";
          }}
        />
        <div className="min-w-0">
          <p className="truncate font-display text-[0.95rem] font-semibold text-[#1c1c1c]">
            {sign.name} ({sign.english})
          </p>
          <p className="text-[11px] text-[#8a8580]">Rashi Crystal Bracelet</p>
        </div>
      </div>

      <div className="card-hover relative mt-3 overflow-hidden rounded-xl bg-[#f6f3ee]">
        <Link href={productHref(product)} className="block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolveImageUrl(img.url)}
            alt={product.title}
            className="block aspect-square w-full object-cover object-center"
          />
        </Link>
        {off > 0 ? (
          <span className="absolute right-2 top-2 z-[2] rounded-md bg-[#1c2434] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
            Sale
          </span>
        ) : null}
        <HoverDetails labels={details} />
        {inCart ? (
          <div
            className="product-card__bag product-card__bag--qty z-[2]"
            style={{ color: "#ffffff" }}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
          >
            <button
              type="button"
              aria-label="Decrease quantity"
              className="px-1 text-base leading-none"
              onClick={(event) => bumpQty(event, qty - 1)}
            >
              −
            </button>
            <span className="min-w-[1.25rem] text-center text-xs font-semibold tabular-nums">{qty}</span>
            <button
              type="button"
              aria-label="Increase quantity"
              className="px-1 text-base leading-none disabled:opacity-40"
              disabled={qty >= maxQty}
              onClick={(event) => bumpQty(event, qty + 1)}
            >
              +
            </button>
          </div>
        ) : (
          <BagButton label={bagLabel} onClick={add} disabled={stock <= 0} />
        )}
      </div>

      <div className="mt-3 flex items-center gap-1.5 px-1 text-[11px] text-[#6b6660]">
        {rating ? (
          <span className="inline-flex items-center gap-1 font-semibold text-[#1c1c1c]">
            <span className="text-[#f5a524]">●</span>
            {rating.toFixed(1)}
          </span>
        ) : null}
        {stones ? <span className="truncate">{stones}</span> : null}
      </div>

      {intention ? (
        <p className="mt-2 px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a6a2f]">
          {intention}
        </p>
      ) : null}

      <Link
        href={productHref(product)}
        className="mt-1 line-clamp-2 px-1 text-[13px] font-medium leading-snug text-[#1c1c1c]"
      >
        {product.title}
      </Link>

      <p className="mt-2 flex items-baseline gap-2 px-1">
        <span className="text-base font-semibold text-[#1c1c1c]">{formatINR(sale)}</span>
        {mrp > sale ? (
          <span className="text-xs text-[#9a9590] line-through">{formatINR(mrp)}</span>
        ) : null}
        {off > 0 ? <span className="text-xs font-semibold text-[#c45c26]">{off}% off</span> : null}
      </p>

      <div className="card-hover__cta mt-auto pt-2">
        {stock <= 0 ? (
          <button type="button" disabled className="btn w-full cursor-not-allowed bg-stone-200 text-ink-soft">
            Out of stock
          </button>
        ) : inCart ? (
          <CartQtyBar
            qty={qty}
            maxQty={maxQty}
            onMinus={(event) => bumpQty(event, qty - 1)}
            onPlus={(event) => bumpQty(event, qty + 1)}
          />
        ) : (
          <button type="button" onClick={add} className="btn btn-primary w-full">
            Add To Cart
          </button>
        )}
      </div>
    </article>
  );
}
