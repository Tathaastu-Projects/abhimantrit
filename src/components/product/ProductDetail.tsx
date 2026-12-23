"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ProductVideo, StoreProduct } from "@/types/product";
import { discountPercent, productHref, productUrlKey, resolveImageUrl } from "@/lib/format";
import { useCartStore } from "@/lib/cart-store";
import { ProductCarousel } from "@/components/home/ProductCarousel";
import { WishlistButton } from "@/components/product/WishlistButton";
import { ProductReviews } from "@/components/product/ProductReviews";
import { RichHtml } from "@/components/product/RichHtml";
import { FaqAccordion } from "@/components/home/FaqAccordion";
import { PincodeCheck } from "@/components/product/PincodeCheck";
import { ProductInfoAccordion } from "@/components/product/ProductInfoAccordion";
import { ProductAPlus } from "@/components/product/ProductAPlus";
import { ProductVideos } from "@/components/product/ProductVideos";
import { cn } from "@/lib/cn";
import { stripHtml } from "@/lib/richText";
import { formatINR } from "@/lib/format";

const TRUST = [
  { label: "Lab certified", hint: "Authenticity checked", color: "text-[#067d62]", accent: "border-l-[#067d62]" },
  { label: "Secure checkout", hint: "Encrypted payments", color: "text-[#0a6bc2]", accent: "border-l-[#0a6bc2]" },
  { label: "Pan-India delivery", hint: "Careful packaging", color: "text-[#c7511f]", accent: "border-l-[#c7511f]" },
];

/** Compact Amazon-style action buttons (price stays the main attraction). */
const BTN_BASE =
  "inline-flex h-9 items-center justify-center rounded-full px-4 text-xs font-semibold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50";
const BTN_CART = `${BTN_BASE} bg-[#ffd814] text-[#0f1111] hover:bg-[#f7ca00]`;
const BTN_BUY = `${BTN_BASE} bg-[#ffa41c] text-[#0f1111] hover:bg-[#fa8900]`;

export function ProductDetail({
  product,
  related,
  boughtTogether = [],
  commonVideos,
}: {
  product: StoreProduct;
  related: StoreProduct[];
  boughtTogether?: StoreProduct[];
  commonVideos?: { title?: string; videos: ProductVideo[] };
}) {
  const productFaqs = (product.faqs || []).filter(
    (f) => String(f?.question || "").trim() && String(f?.answer || "").trim(),
  );
  const addItem = useCartStore((s) => s.addItem);
  const updateQty = useCartStore((s) => s.updateQty);
  const router = useRouter();
  const pathname = usePathname();
  const activeVariants = useMemo(
    () => (product.variants || []).filter((v) => v.isActive),
    [product.variants],
  );
  const [variantId, setVariantId] = useState<string | undefined>(activeVariants[0]?._id);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const want = productHref(product);
    if (!want || !pathname) return;
    if (pathname.replace(/\/$/, "") !== want.replace(/\/$/, "")) {
      router.replace(want);
    }
  }, [pathname, product, router]);

  const selected = activeVariants.find((v) => v._id === variantId);
  const cartLine = useCartStore(
    (s) =>
      s.items.find(
        (i) =>
          i.productId === product._id &&
          (i.variantId || null) === (selected?._id || null),
      ) || null,
  );
  const inCart = Boolean(cartLine);
  const cartQty = cartLine?.qty || 0;
  const images = product.images?.length
    ? product.images
    : [{ url: "/placeholder-product.svg", alt: product.title, isPrimary: true }];
  const [activeImage, setActiveImage] = useState(
    images.find((i) => i.isPrimary)?.url || images[0].url,
  );

  const sale = selected?.salePrice ?? product.effectiveSalePrice ?? product.salePrice;
  const mrp = selected?.mrp ?? product.effectiveMrp ?? product.mrp;
  const stock = selected?.quantity ?? product.effectiveStock ?? product.totalStock ?? product.quantity;
  const discount = product.effectiveDiscountPercent ?? product.discountPercent;
  const off = discount && discount > 0 ? discount : discountPercent(mrp, sale);
  const savings = mrp > sale ? mrp - sale : 0;
  const outOfStock = stock <= 0;

  function addToCart(goCheckout = false) {
    if (activeVariants.length && !selected) {
      setMsg("Please select a variant");
      return;
    }
    if (outOfStock) {
      setMsg("This item is out of stock");
      return;
    }
    if (inCart) {
      if (goCheckout) {
        window.location.href = "/checkout";
        return;
      }
      useCartStore.getState().openDrawer();
      return;
    }
    addItem({
      productId: product._id,
      slug: productUrlKey(product),
      title: product.title,
      image: resolveImageUrl(activeImage),
      sku: selected?.sku || product.sku,
      variantId: selected?._id || null,
      variantLabel: selected?.label,
      unitSalePrice: sale,
      unitMrp: mrp,
      qty: 1,
      maxQty: stock,
    });
    setMsg(goCheckout ? "Redirecting…" : "Added to cart");
    if (goCheckout) window.location.href = "/checkout";
  }

  const atcControls = (
    <>
      {inCart ? (
        <div
          className="flex h-9 min-w-[120px] items-center justify-between gap-1 rounded-full bg-[#ffd814] px-1.5 text-[#0f1111] shadow-sm"
          role="group"
          aria-label="Cart quantity"
        >
          <button
            type="button"
            className="flex h-7 w-7 items-center justify-center rounded-full text-base leading-none transition hover:bg-black/10"
            aria-label="Decrease quantity"
            onClick={() => updateQty(product._id, selected?._id || null, cartQty - 1)}
          >
            −
          </button>
          <span className="min-w-[1.5rem] text-center text-sm font-semibold tabular-nums">
            {cartQty}
          </span>
          <button
            type="button"
            className="flex h-7 w-7 items-center justify-center rounded-full text-base leading-none transition hover:bg-black/10 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Increase quantity"
            disabled={cartQty >= (cartLine?.maxQty ?? stock ?? 99)}
            onClick={() => updateQty(product._id, selected?._id || null, cartQty + 1)}
          >
            +
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={outOfStock}
          onClick={() => addToCart(false)}
          className={cn(BTN_CART, "min-w-[120px]")}
        >
          Add to Cart
        </button>
      )}
      <button
        type="button"
        disabled={outOfStock}
        onClick={() => addToCart(true)}
        className={cn(BTN_BUY, "min-w-[100px]")}
      >
        {inCart ? "Checkout" : "Buy Now"}
      </button>
      <WishlistButton
        productId={product._id}
        sku={selected?.sku || product.sku}
        slug={productUrlKey(product)}
        title={product.title}
        value={sale}
      />
    </>
  );

  return (
    <div className="w-full bg-white pb-24">
      <div className="w-full px-3 py-3 sm:px-4 md:px-5 lg:px-6 xl:px-8">
        <nav className="mb-2 truncate text-[12px] text-ink-soft">
          <Link href="/" className="transition hover:text-forest">
            Home
          </Link>
          <span className="mx-1.5 opacity-40">/</span>
          <Link href={`/${product.category}`} className="capitalize transition hover:text-forest">
            {product.category}
          </Link>
          <span className="mx-1.5 opacity-40">/</span>
          <span className="text-ink">{product.title}</span>
        </nav>

        <div className="grid w-full items-start gap-4 lg:grid-cols-2 lg:gap-6 xl:gap-8">
          <div className="w-full min-w-0 lg:sticky lg:top-20 lg:self-start">
            <div
              className={cn(
                "grid w-full items-start gap-2 sm:gap-2.5",
                images.length > 1 ? "grid-cols-[auto_minmax(0,1fr)]" : "grid-cols-1",
              )}
            >
              {images.length > 1 ? (
                <div className="flex max-h-[min(78vh,640px)] w-[3.75rem] flex-col gap-1.5 overflow-y-auto overscroll-contain sm:w-[4.25rem] sm:gap-2">
                  {images.slice(0, 8).map((img) => (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() => setActiveImage(img.url)}
                      className={cn(
                        "aspect-square w-full shrink-0 overflow-hidden rounded-xl bg-[#f6f3ee] ring-2 transition",
                        activeImage === img.url
                          ? "ring-forest"
                          : "ring-transparent hover:ring-black/10",
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolveImageUrl(img.url)}
                        alt={img.alt || product.title}
                        className="h-full w-full object-cover object-center"
                      />
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="w-full overflow-hidden rounded-2xl bg-[#f6f3ee] ring-1 ring-black/[0.04]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveImageUrl(activeImage)}
                  alt={product.title}
                  className="block h-auto w-full"
                />
              </div>
            </div>
          </div>

          <div className="flex min-w-0 w-full flex-col">
            <div className="flex flex-wrap gap-1.5">
              {product.isBestSeller ? (
                <span className="rounded-md bg-[#e47911] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-white">
                  Bestseller
                </span>
              ) : null}
              {product.isFeatured ? (
                <span className="rounded-md bg-[#fff4d6] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#b45f06]">
                  Featured
                </span>
              ) : null}
              {product.isNewArrival ? (
                <span className="rounded-md bg-[#e3f2fd] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#0a6bc2]">
                  New
                </span>
              ) : null}
            </div>

            <h1 className="mt-1.5 font-display text-[1.4rem] leading-[1.2] tracking-tight text-ink md:text-[1.65rem] xl:text-[1.8rem]">
              {product.title}
            </h1>

            {(product.ratingCount || 0) > 0 ? (
              <p className="mt-1.5 flex items-center gap-2 text-xs text-ink-soft">
                <span className="stars text-sm">
                  <span>{"★".repeat(Math.round(product.ratingAvg || 0))}</span>
                  <span className="stars__empty">
                    {"★".repeat(5 - Math.round(product.ratingAvg || 0))}
                  </span>
                </span>
                <span className="font-medium">
                  {product.ratingAvg?.toFixed(1)} · {product.ratingCount} reviews
                </span>
              </p>
            ) : null}

            <div className="mt-2.5 border-y border-[var(--border)] py-3">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-3xl font-semibold leading-none tracking-tight text-ink md:text-[2.5rem]">
                  {formatINR(sale)}
                </span>
                {off > 0 ? (
                  <span className="text-xl font-medium leading-none text-[#cc0c39] md:text-2xl">
                    -{off}%
                  </span>
                ) : null}
              </div>
              {mrp > sale ? (
                <p className="mt-1.5 text-sm text-ink-soft">
                  M.R.P.: <span className="line-through">{formatINR(mrp)}</span>
                </p>
              ) : null}
              {savings > 0 ? (
                <p className="mt-0.5 text-sm font-semibold text-[#067d62]">
                  You save {formatINR(savings)} ({off}%)
                </p>
              ) : null}
              <p className="mt-1 text-[11px] text-ink-soft">
                Price includes GST and delivery. No extra charges.
              </p>
            </div>

            {activeVariants.length ? (
              <div className="mt-2.5">
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                  Select option
                </p>
                <div className="flex flex-wrap gap-2">
                  {activeVariants.map((v) => (
                    <button
                      key={v._id || v.label}
                      type="button"
                      onClick={() => setVariantId(v._id)}
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
                        variantId === v._id
                          ? "border-forest bg-forest text-white shadow-sm"
                          : "border-[var(--border)] bg-white text-ink hover:border-forest/30",
                      )}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <p
              className={cn(
                "mt-2.5 text-lg font-semibold",
                outOfStock ? "text-[#cc0c39]" : stock <= 5 ? "text-[#c7511f]" : "text-[#007600]",
              )}
            >
              {outOfStock
                ? "Currently unavailable"
                : stock <= 5
                  ? `Only ${stock} left in stock - order soon`
                  : "In stock"}
              {!outOfStock && stock > 5 ? (
                <span className="ml-2 text-xs font-medium text-ink-soft">Ready to ship</span>
              ) : null}
            </p>

            <div className="mt-2.5 hidden flex-wrap items-center gap-2 lg:flex">{atcControls}</div>
            {msg ? <p className="mt-2 hidden text-xs font-medium text-forest lg:block">{msg}</p> : null}

            <PincodeCheck />

            {product.shortDescription && stripHtml(product.shortDescription) ? (
              <RichHtml
                html={product.shortDescription}
                className="mt-3 max-w-xl text-[13px] leading-snug text-ink-soft"
              />
            ) : null}

            <ProductVideos videos={product.videos} />

            <div className="mt-3 -mx-1 flex gap-2 overflow-x-auto overscroll-x-contain px-1 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {TRUST.map((t) => (
                <div
                  key={t.label}
                  className={cn(
                    "min-w-[9.5rem] flex-1 rounded-xl border border-l-4 border-[var(--border)] bg-[#faf8f5] px-2.5 py-2 sm:min-w-[10.5rem]",
                    t.accent,
                  )}
                >
                  <p className={cn("text-[11px] font-bold md:text-xs", t.color)}>{t.label}</p>
                  <p className="mt-0.5 text-[10px] text-ink-soft">{t.hint}</p>
                </div>
              ))}
            </div>

            {product.intentions?.length ? (
              <div className="mt-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                  Intentions
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {product.intentions.map((i) => (
                    <Link
                      key={i}
                      href={`/intention/${encodeURIComponent(String(i).toLowerCase())}`}
                      className="rounded-full border border-[var(--border)] bg-white px-3 py-1 text-xs text-ink transition hover:border-forest/40 hover:text-forest"
                    >
                      {i}
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}

            <ProductInfoAccordion
              sections={product.contentSections}
              storyHtml={product.description}
            />
          </div>
        </div>
      </div>

      <ProductAPlus modules={product.aPlusModules} productTitle={product.title} />

      <section className="w-full border-y border-[var(--border)] bg-[#f7f4ef]">
        <div className="mx-auto grid w-full max-w-6xl items-start gap-5 px-3 py-5 sm:px-4 md:grid-cols-2 md:gap-6 md:px-5 md:py-6 lg:px-6">
          <div className="min-w-0">
            {productFaqs.length ? (
              <FaqAccordion faqs={productFaqs} compact embedded />
            ) : (
              <div className="min-w-0">
                <h2 className="font-display text-xl text-ink md:text-2xl">FAQs</h2>
                <p className="mt-0.5 text-[12px] text-ink-soft">
                  Product FAQs will appear here once added in admin.
                </p>
              </div>
            )}
          </div>
          <div className="min-w-0 border-t border-[var(--border)] pt-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
            <ProductReviews
              slug={product.slug}
              ratingAvg={product.ratingAvg}
              ratingCount={product.ratingCount}
              embedded
            />
          </div>
        </div>
      </section>

      {boughtTogether.length ? (
        <div className="border-t border-[var(--border)] bg-white">
          <ProductCarousel
            title="Frequently bought together"
            products={boughtTogether}
            limit={4}
            variant="related"
          />
        </div>
      ) : null}

      <div className="border-t border-[var(--border)] bg-[#faf8f5]">
        <ProductVideos
          videos={commonVideos?.videos}
          title={commonVideos?.title}
          variant="section"
        />
        <ProductCarousel title="You may also like" products={related} limit={4} variant="related" />
      </div>

      {/* Sticky Add to Cart — phone + web */}
      <div className="fixed inset-x-0 bottom-0 z-[65] border-t border-[var(--border)] bg-white/95 px-3 py-2.5 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur sm:px-5 lg:px-8">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3">
          <div className="hidden min-w-0 flex-1 items-center gap-3 sm:flex">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolveImageUrl(activeImage)}
              alt=""
              className="h-11 w-11 rounded-lg object-cover ring-1 ring-black/[0.06]"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{product.title}</p>
              <p className="flex items-baseline gap-2">
                <span className="text-xl font-bold leading-tight text-ink">{formatINR(sale)}</span>
                {off > 0 ? <span className="text-sm font-semibold text-[#cc0c39]">-{off}%</span> : null}
              </p>
            </div>
          </div>
          <div className="min-w-0 flex-1 sm:hidden">
            <p className="truncate text-[11px] text-ink-soft">{product.title}</p>
            <p className="flex items-baseline gap-1.5">
              <span className="text-xl font-bold leading-tight text-ink">{formatINR(sale)}</span>
              {off > 0 ? <span className="text-xs font-semibold text-[#cc0c39]">-{off}%</span> : null}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {inCart ? (
              <button
                type="button"
                className={cn(BTN_CART, "sm:min-w-[7.5rem]")}
                onClick={() => useCartStore.getState().openDrawer()}
              >
                View cart
              </button>
            ) : (
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => addToCart(false)}
                className={cn(BTN_CART, "sm:min-w-[7.5rem]")}
              >
                Add to Cart
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
