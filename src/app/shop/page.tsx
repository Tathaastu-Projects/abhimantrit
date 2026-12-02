import { getCatalog } from "@/lib/api";
import { searchParamsToCatalog } from "@/lib/catalog-params";
import { CatalogView } from "@/components/catalog/CatalogView";
import { ConsultationCta } from "@/components/home/ConsultationCta";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return buildPageMetadata("shop");
}

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ShopPage({ searchParams }: Props) {
  const sp = await searchParams;
  const params = searchParamsToCatalog(sp);
  const catalog = await getCatalog(params);

  return (
    <>
      <CatalogView
        title="All Products"
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "All Products" }]}
        products={catalog.data}
        pagination={catalog.pagination}
        facets={catalog.facets}
        sortOptions={catalog.sortOptions}
        error={catalog.success === false ? catalog.message : undefined}
      />
      <ConsultationCta
        cta={{
          title: "Not sure what to wear? Talk to our experts",
          subtitle: "Get a free recommendation aligned to your intention.",
          ctaLabel: "Request consultation",
          ctaHref: "/contact",
        }}
      />
    </>
  );
}
