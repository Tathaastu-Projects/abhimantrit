import { notFound, redirect } from "next/navigation";
import { getCatalog, FALLBACK_INTENTIONS } from "@/lib/api";
import { searchParamsToCatalog } from "@/lib/catalog-params";
import { CatalogView } from "@/components/catalog/CatalogView";

type Props = {
  params: Promise<{ intention: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const INTENTION_BY_LOWER: Record<string, (typeof FALLBACK_INTENTIONS)[number]> = Object.fromEntries(
  FALLBACK_INTENTIONS.map((name) => [name.toLowerCase(), name]),
) as Record<string, (typeof FALLBACK_INTENTIONS)[number]>;

const INTENTION_ALIASES: Record<string, (typeof FALLBACK_INTENTIONS)[number]> = {
  love: "Relationship",
};

function resolveIntentionParam(raw: string): (typeof FALLBACK_INTENTIONS)[number] | null {
  const key = decodeURIComponent(raw).trim().toLowerCase();
  return INTENTION_ALIASES[key] || INTENTION_BY_LOWER[key] || null;
}

export default async function IntentionPage({ params, searchParams }: Props) {
  const { intention: raw } = await params;
  const intention = resolveIntentionParam(raw);
  if (!intention) notFound();

  // Temporary redirect only — permanent (308) gets cached by Edge and can
  // flash ERR_TOO_MANY_REDIRECTS after a bad redirect was shipped earlier.
  const canonicalPath = intention.toLowerCase();
  if (decodeURIComponent(raw).toLowerCase() !== canonicalPath) {
    redirect(`/intention/${canonicalPath}`);
  }

  const sp = await searchParams;
  const catalog = await getCatalog(searchParamsToCatalog(sp, { intention }));

  return (
    <CatalogView
      title={`${intention} collection`}
      subtitle={`Pieces aligned with ${intention.toLowerCase()} — filtered live from our listed catalog.`}
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Intentions" },
        { label: intention },
      ]}
      products={catalog.data}
      pagination={catalog.pagination}
      facets={catalog.facets}
      sortOptions={catalog.sortOptions}
      error={catalog.success === false ? catalog.message : undefined}
    />
  );
}
