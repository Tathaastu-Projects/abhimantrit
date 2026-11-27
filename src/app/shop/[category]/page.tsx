import { permanentRedirect } from "next/navigation";
import { categoryHref, isShopCategory } from "@/lib/categoryRoutes";

type Props = {
  params: Promise<{ category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Old /shop/{category} URLs permanently redirect to /{category}. */
export default async function ShopCategoryRedirect({ params, searchParams }: Props) {
  const { category } = await params;
  const sp = await searchParams;
  const dest = isShopCategory(category) || category === "stone" || category === "other"
    ? categoryHref(category)
    : "/shop";

  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(sp || {})) {
    if (value == null) continue;
    if (Array.isArray(value)) value.forEach((v) => q.append(key, v));
    else q.set(key, value);
  }
  const qs = q.toString();
  permanentRedirect(qs ? `${dest}?${qs}` : dest);
}
