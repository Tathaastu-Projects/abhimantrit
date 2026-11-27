/** Canonical category slugs used by /{category} (no /shop prefix). */
export const SHOP_CATEGORIES = [
  "crystal-bracelets",
  "rudraksha",
  "crystal-anklets",
  "tumbles",
  "crystal-trees",
  "pyramids",
  "loose-stones",
  "mala",
  "photo-frames",
  "other",
] as const;

export type ShopCategory = (typeof SHOP_CATEGORIES)[number];

function categoryPath(slug: string) {
  return `/${slug}`;
}

/** Map legacy tile ids / old paths → current /{slug} routes. */
const LEGACY_HREF: Record<string, string> = {
  bracelets: categoryPath("crystal-bracelets"),
  bracelet: categoryPath("crystal-bracelets"),
  "crystal-bracelets": categoryPath("crystal-bracelets"),
  anklets: categoryPath("crystal-anklets"),
  anklet: categoryPath("crystal-anklets"),
  "crystal-anklets": categoryPath("crystal-anklets"),
  trees: categoryPath("crystal-trees"),
  tree: categoryPath("crystal-trees"),
  "crystal-trees": categoryPath("crystal-trees"),
  stones: categoryPath("loose-stones"),
  gemstone: categoryPath("loose-stones"),
  gemstones: categoryPath("loose-stones"),
  "loose-stones": categoryPath("loose-stones"),
  frame: categoryPath("photo-frames"),
  frames: categoryPath("photo-frames"),
  "photo-frame": categoryPath("photo-frames"),
  "photo-frames": categoryPath("photo-frames"),
  crystal: categoryPath("tumbles"),
  tumbles: categoryPath("tumbles"),
  tumble: categoryPath("tumbles"),
  rudraksha: categoryPath("rudraksha"),
  pyramids: categoryPath("pyramids"),
  pyramid: categoryPath("pyramids"),
  mala: categoryPath("mala"),
  other: categoryPath("other"),
  yantra: categoryPath("photo-frames"),
  combo: categoryPath("crystal-bracelets"),
};

export function isShopCategory(slug?: string | null): boolean {
  const s = String(slug || "").trim().toLowerCase();
  return (SHOP_CATEGORIES as readonly string[]).includes(s);
}

/** Canonical public path for a category slug, e.g. rudraksha → /rudraksha */
export function categoryHref(slug?: string | null): string {
  const s = String(slug || "").trim().toLowerCase();
  if (!s) return "/shop";
  if (LEGACY_HREF[s]) return LEGACY_HREF[s];
  if (isShopCategory(s)) return categoryPath(s);
  return categoryPath(s);
}

export function shopCategoryHref(input?: string | null, tileId?: string | null): string {
  const raw = String(input || "").trim();
  const id = String(tileId || "").trim().toLowerCase();

  if (id && LEGACY_HREF[id]) return LEGACY_HREF[id];

  if (!raw) return "/shop";

  // Already a category path: /shop/rudraksha or /rudraksha
  const pathOnly = raw.split("?")[0].replace(/\/+$/, "");
  const shopMatch = pathOnly.match(/^\/shop\/([a-z0-9-]+)$/i);
  if (shopMatch) {
    return categoryHref(shopMatch[1]);
  }
  const rootMatch = pathOnly.match(/^\/([a-z0-9-]+)$/i);
  if (rootMatch && (LEGACY_HREF[rootMatch[1].toLowerCase()] || isShopCategory(rootMatch[1]))) {
    return categoryHref(rootMatch[1]);
  }

  // Old search-style links: /shop?q=anklet
  try {
    const url = new URL(raw, "https://abhimantrit.local");
    if (url.pathname === "/shop" || url.pathname === "/shop/") {
      const q = (url.searchParams.get("q") || "").toLowerCase();
      if (q.includes("anklet")) return categoryHref("crystal-anklets");
      if (q.includes("bracelet")) return categoryHref("crystal-bracelets");
      if (q.includes("tumble")) return categoryHref("tumbles");
      if (q.includes("pyramid")) return categoryHref("pyramids");
      if (q.includes("tree")) return categoryHref("crystal-trees");
      if (q.includes("frame")) return categoryHref("photo-frames");
      if (q.includes("stone") || q.includes("gem")) return categoryHref("loose-stones");
      if (q.includes("rudraksha") || q.includes("mukhi")) return categoryHref("rudraksha");
      if (q.includes("mala")) return categoryHref("mala");
    }
  } catch {
    /* ignore */
  }

  if (LEGACY_HREF[raw.toLowerCase()]) return LEGACY_HREF[raw.toLowerCase()];
  if (raw.startsWith("/shop/")) return categoryHref(raw.replace(/^\/shop\//, ""));
  if (raw.startsWith("/")) return raw;
  return categoryHref(raw);
}
