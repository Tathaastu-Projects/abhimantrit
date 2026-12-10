import type { CatalogParams } from "@/types/product";

/**
 * SEO collection pages with clean URLs: /collections/{slug}
 *
 * These replace long filter URLs such as /rudraksha?origin=Indonesian with a
 * short, keyword-rich path that can be indexed and put in the sitemap.
 * Filters are applied on the server, so they work on every environment
 * without having to create anything in the admin panel.
 */
export type VirtualCollection = {
  slug: string;
  title: string;
  subtitle: string;
  /** Used for <title> / meta description / breadcrumbs */
  metaTitle: string;
  metaDescription: string;
  /** Parent category page (breadcrumb + banner) */
  parent: { label: string; href: string; key: string };
  /** Catalog filters that always apply on this page */
  filters: CatalogParams;
};

const ZODIAC_SIGNS = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
];

export const VIRTUAL_COLLECTIONS: VirtualCollection[] = [
  {
    slug: "zodiac-bracelets",
    title: "Zodiac Sign Bracelets",
    subtitle: "Crystal bracelets chosen for your zodiac sign — all 12 rashi.",
    metaTitle: "Zodiac Sign Bracelets | Siddhmantrit by Tathasstu",
    metaDescription:
      "Shop energised zodiac sign crystal bracelets for Aries, Taurus, Gemini, Cancer, Leo, Virgo, Libra, Scorpio, Sagittarius, Capricorn, Aquarius and Pisces — X-ray & lab certified.",
    parent: { label: "Crystal Bracelets", href: "/crystal-bracelets", key: "crystal-bracelets" },
    filters: { category: "crystal-bracelets", zodiac: ZODIAC_SIGNS.join(",") },
  },
  {
    slug: "indonesian-rudraksha",
    title: "Indonesian Rudraksha",
    subtitle: "Original Indonesian Rudraksha beads, 1 to 14 Mukhi.",
    metaTitle: "Indonesian Rudraksha | Siddhmantrit by Tathasstu",
    metaDescription:
      "Shop energised original Indonesian Rudraksha from 1 to 14 Mukhi — X-ray & lab certified, by Siddhmantrit by Tathasstu.",
    parent: { label: "Rudraksha", href: "/rudraksha", key: "rudraksha" },
    filters: { category: "rudraksha", origin: "Indonesian" },
  },
  {
    slug: "nepali-rudraksha",
    title: "Nepali Rudraksha",
    subtitle: "Original Nepali Rudraksha beads, 4 to 13 Mukhi.",
    metaTitle: "Nepali Rudraksha | Siddhmantrit by Tathasstu",
    metaDescription:
      "Shop energised original Nepali Rudraksha from 4 to 13 Mukhi — X-ray & lab certified, by Siddhmantrit by Tathasstu.",
    parent: { label: "Rudraksha", href: "/rudraksha", key: "rudraksha" },
    filters: { category: "rudraksha", origin: "Nepali" },
  },
  {
    slug: "rudraksha-accessories",
    title: "Rudraksha Accessories",
    subtitle: "Rudraksha bracelets and malas, with crystals and Karungali.",
    metaTitle: "Rudraksha Bracelets & Malas | Siddhmantrit by Tathasstu",
    metaDescription:
      "Shop energised Rudraksha bracelets and malas — Clear Quartz & Rudraksha, Rudraksha & Karungali and more, by Siddhmantrit by Tathasstu.",
    parent: { label: "Rudraksha", href: "/rudraksha", key: "rudraksha" },
    filters: { category: "crystal-bracelets,mala", q: "rudraksha" },
  },
];

export function getVirtualCollection(slug: string): VirtualCollection | undefined {
  const key = String(slug || "").trim().toLowerCase();
  return VIRTUAL_COLLECTIONS.find((c) => c.slug === key);
}
