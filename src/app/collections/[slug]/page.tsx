import type { Metadata } from "next";
import { getBanners, getCatalog, getCollection } from "@/lib/api";
import { searchParamsToCatalog } from "@/lib/catalog-params";
import { CatalogView } from "@/components/catalog/CatalogView";
import { CategoryBanner } from "@/components/catalog/CategoryBanner";
import { ConsultationCta } from "@/components/home/ConsultationCta";
import { notFound } from "next/navigation";
import { getVirtualCollection } from "@/lib/virtualCollections";
import { getSiteUrl } from "@/lib/site";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const CTA = {
  title: "Not sure what to wear? Talk to our experts",
  subtitle: "Get a free recommendation aligned to your intention.",
  ctaLabel: "Request consultation",
  ctaHref: "/contact",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const path = `/collections/${slug.toLowerCase()}`;
  const virtual = getVirtualCollection(slug);

  let title = "";
  let description = "";
  if (virtual) {
    title = virtual.metaTitle;
    description = virtual.metaDescription;
  } else {
    const { collection } = await getCollection(slug, { withProducts: false, includeFacets: false });
    if (!collection || typeof collection.title !== "string") return {};
    title = collection.seo?.metaTitle || `${collection.title} | Siddhmantrit by Tathasstu`;
    description =
      collection.seo?.metaDescription || collection.description || collection.subtitle || "";
  }

  return {
    metadataBase: new URL(getSiteUrl()),
    title: { absolute: title },
    description,
    // Filtered / sorted / paginated versions all point to the clean URL
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: "Siddhmantrit by Tathasstu", type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;

  // Clean-URL SEO collections (e.g. /collections/indonesian-rudraksha)
  const virtual = getVirtualCollection(slug);
  if (virtual) {
    const base = searchParamsToCatalog(sp, { sort: "best_selling" });
    const params2: Record<string, unknown> = { ...base };
    // Fixed filters apply unless the shopper picked their own value in the sidebar
    for (const [key, value] of Object.entries(virtual.filters)) {
      if (!params2[key]) params2[key] = value;
    }
    const sortFromUrl = Array.isArray(sp.sort) ? sp.sort[0] : sp.sort;
    if (sortFromUrl) params2.sort = sortFromUrl;

    const [catalog, banners] = await Promise.all([
      getCatalog(params2 as Parameters<typeof getCatalog>[0]),
      getBanners("category-banner"),
    ]);

    return (
      <>
        <CategoryBanner
          categoryKey={virtual.parent.key}
          title={virtual.title}
          subtitle={virtual.subtitle}
          ctaHref="#catalog"
          banners={banners}
        />
        <CatalogView
          title={virtual.title}
          hideTitle
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: virtual.parent.label, href: virtual.parent.href },
            { label: virtual.title },
          ]}
          products={catalog.data}
          pagination={catalog.pagination}
          facets={catalog.facets}
          sortOptions={catalog.sortOptions}
          error={catalog.success === false ? catalog.message : undefined}
        />
        <ConsultationCta cta={CTA} />
      </>
    );
  }

  const [result, banners] = await Promise.all([
    getCollection(slug, {
      ...searchParamsToCatalog(sp),
      withProducts: true,
      includeFacets: true,
    }),
    getBanners("category-banner"),
  ]);

  if (!result.collection) notFound();

  const c = result.collection;

  return (
    <>
      <CategoryBanner
        categoryKey={slug}
        title={c.title}
        eyebrow="Puja Essentials"
        subtitle={c.subtitle || c.description || "Authentic items for your daily rituals."}
        ctaHref="#catalog"
        banners={banners}
      />
      <CatalogView
        title={c.title}
        hideTitle
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Puja Essentials", href: "/shop" },
          { label: c.title },
        ]}
        products={result.products}
        pagination={result.pagination}
        facets={result.facets}
        faqs={c.faqs}
        comparisonTable={c.comparisonTable}
        error={
          result.success === false
            ? "message" in result
              ? String(result.message)
              : "Failed"
            : undefined
        }
      />
      <ConsultationCta cta={CTA} />
    </>
  );
}
