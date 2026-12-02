import Link from "next/link";
import type { StoreBanner } from "@/types/product";
import { resolveBannerUrl } from "@/lib/format";
import { getCategoryBannerSrc } from "@/lib/category-banners";
import { HomeHero, type HeroSlide } from "@/components/home/HomeHero";

type Props = {
  /** Main heading */
  title: string;
  subtitle?: string;
  /** Route key for dynamic banner lookup */
  categoryKey?: string;
  eyebrow?: string;
  ctaHref?: string;
  ctaLabel?: string;
  banners?: StoreBanner[];
};

function toCategorySlide(b: StoreBanner, defaultTitle = ""): HeroSlide | null {
  if (!b.imageUrl) return null;
  const line1 = b.title?.trim() || "";
  const line2 = b.titleLine2?.trim() || "";
  return {
    src: resolveBannerUrl(b.imageUrl),
    alt: line1 || line2 || `${defaultTitle || "Category"} banner`,
    title: [line1, line2],
    subtitle: b.subtitle?.trim() || "",
    cta: b.ctaLabel ? b.ctaLabel.trim() : "",
    href: b.ctaHref || (b.category ? `/${b.category}` : "#catalog"),
  };
}

/**
 * Collection / category banner — full-width image only.
 * Multiple admin banners still use the home-style carousel.
 */
export function CategoryBanner({ title, categoryKey, banners }: Props) {
  const matching = (banners || []).filter(
    (b) =>
      b.isActive !== false &&
      (b.key === "category-banner" || b.key === `category-${categoryKey}`) &&
      b.category === categoryKey,
  );

  const slides = matching
    .map((b) => toCategorySlide(b, title))
    .filter((s): s is HeroSlide => Boolean(s?.src));

  if (slides.length > 1) {
    return (
      <div className="w-full">
        <HomeHero slides={slides} />
      </div>
    );
  }

  // Image-only banner: the picture itself carries the message (no text / button beside it).
  const slide = slides[0];
  const imageSrc = slide?.src || getCategoryBannerSrc(categoryKey);
  const adminHref = slide?.href && !slide.href.startsWith("#") ? slide.href : "";

  const image = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imageSrc}
      alt={slide?.alt || title}
      className="block h-auto w-full"
      fetchPriority="high"
    />
  );

  return (
    <section className="w-full border-b border-black/[0.04] bg-[#f7f3ec]">
      <h1 className="sr-only">{title}</h1>
      <div className="mx-auto w-full max-w-[1920px]">
        {adminHref ? <Link href={adminHref}>{image}</Link> : image}
      </div>
    </section>
  );
}
