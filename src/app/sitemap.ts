import type { MetadataRoute } from "next";
import { getBlogs, getCatalog, FALLBACK_CATEGORIES, FALLBACK_INTENTIONS } from "@/lib/api";
import { getApiBaseUrlOrEmpty } from "@/lib/env";
import { productUrlKey } from "@/lib/format";
import { getSiteUrl } from "@/lib/site";
import { VIRTUAL_COLLECTIONS } from "@/lib/virtualCollections";

export const revalidate = 3600; // refresh sitemap hourly

type CollectionRow = { slug?: string; updatedAt?: string };

async function fetchAllProductSlugs(): Promise<Array<{ slug: string; updatedAt?: string }>> {
  const out: Array<{ slug: string; updatedAt?: string }> = [];
  let page = 1;
  let pages = 1;

  while (page <= pages && page <= 50) {
    const catalog = await getCatalog({
      page,
      limit: 100,
      sort: "newest",
      includeFacets: false,
    });
    pages = Math.max(1, Number(catalog.pagination?.pages) || 1);
    for (const product of catalog.data || []) {
      const slug = productUrlKey(product);
      if (!slug) continue;
      out.push({
        slug,
        updatedAt: (product as { updatedAt?: string }).updatedAt,
      });
    }
    page += 1;
  }

  return out;
}

async function fetchAllBlogSlugs(): Promise<Array<{ slug: string; updatedAt?: string }>> {
  const out: Array<{ slug: string; updatedAt?: string }> = [];
  let page = 1;
  let pages = 1;

  while (page <= pages && page <= 20) {
    const { posts, pagination } = await getBlogs(page, 50);
    pages = Math.max(1, Number(pagination?.pages) || 1);
    for (const post of posts || []) {
      const slug = String(post.slug || "").trim();
      if (!slug) continue;
      out.push({
        slug,
        updatedAt: (post as { updatedAt?: string; publishedAt?: string }).updatedAt
          || (post as { publishedAt?: string }).publishedAt,
      });
    }
    page += 1;
  }

  return out;
}

async function fetchCollectionSlugs(): Promise<Array<{ slug: string; updatedAt?: string }>> {
  try {
    const base = getApiBaseUrlOrEmpty();
    if (!base) return [];
    const res = await fetch(`${base}/api/store/collections`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const body = (await res.json()) as { data?: CollectionRow[] };
    return (body.data || [])
      .map((row) => ({
        slug: String(row.slug || "").trim().toLowerCase(),
        updatedAt: row.updatedAt,
      }))
      .filter((row) => row.slug);
  } catch {
    return [];
  }
}

function entry(
  path: string,
  opts?: { lastModified?: string | Date; changeFrequency?: MetadataRoute.Sitemap[number]["changeFrequency"]; priority?: number },
): MetadataRoute.Sitemap[number] {
  return {
    url: `${getSiteUrl()}${path}`,
    lastModified: opts?.lastModified ? new Date(opts.lastModified) : new Date(),
    changeFrequency: opts?.changeFrequency || "weekly",
    priority: opts?.priority ?? 0.7,
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    entry("/", { changeFrequency: "daily", priority: 1, lastModified: now }),
    entry("/shop", { changeFrequency: "daily", priority: 0.9, lastModified: now }),
    entry("/about", { changeFrequency: "monthly", priority: 0.6, lastModified: now }),
    entry("/contact", { changeFrequency: "monthly", priority: 0.6, lastModified: now }),
    entry("/consultation", { changeFrequency: "monthly", priority: 0.5, lastModified: now }),
    entry("/blog", { changeFrequency: "weekly", priority: 0.7, lastModified: now }),
    entry("/track-order", { changeFrequency: "monthly", priority: 0.4, lastModified: now }),
    entry("/policies/shipping", { changeFrequency: "yearly", priority: 0.3, lastModified: now }),
    entry("/policies/refund", { changeFrequency: "yearly", priority: 0.3, lastModified: now }),
    entry("/policies/privacy", { changeFrequency: "yearly", priority: 0.3, lastModified: now }),
    entry("/policies/terms", { changeFrequency: "yearly", priority: 0.3, lastModified: now }),
  ];

  const categoryPages = FALLBACK_CATEGORIES.filter((c) => c !== "other").map((category) =>
    entry(`/${category}`, {
      changeFrequency: "daily",
      priority: 0.85,
      lastModified: now,
    }),
  );

  const virtualCollectionPages = VIRTUAL_COLLECTIONS.map((c) =>
    entry(`/collections/${c.slug}`, {
      changeFrequency: "daily",
      priority: 0.8,
      lastModified: now,
    }),
  );

  const intentionPages = FALLBACK_INTENTIONS.map((intention) =>
    entry(`/intention/${intention.toLowerCase()}`, {
      changeFrequency: "weekly",
      priority: 0.75,
      lastModified: now,
    }),
  );

  const [products, blogs, collections] = await Promise.all([
    fetchAllProductSlugs(),
    fetchAllBlogSlugs(),
    fetchCollectionSlugs(),
  ]);

  const productPages = products.map((p) =>
    entry(`/product/${p.slug}`, {
      changeFrequency: "weekly",
      priority: 0.8,
      lastModified: p.updatedAt || now,
    }),
  );

  const blogPages = blogs.map((b) =>
    entry(`/blog/${b.slug}`, {
      changeFrequency: "weekly",
      priority: 0.65,
      lastModified: b.updatedAt || now,
    }),
  );

  const collectionPages = collections.map((c) =>
    entry(`/collections/${c.slug}`, {
      changeFrequency: "weekly",
      priority: 0.7,
      lastModified: c.updatedAt || now,
    }),
  );

  return [
    ...staticPages,
    ...categoryPages,
    ...virtualCollectionPages,
    ...intentionPages,
    ...collectionPages,
    ...productPages,
    ...blogPages,
  ];
}
