import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import {
  getBoughtTogetherProducts,
  getPdpCommonVideos,
  getProductBySlug,
  getRelatedProducts,
} from "@/lib/api";
import { ProductDetail } from "@/components/product/ProductDetail";
import { ProductViewTracker } from "@/components/analytics/ProductViewTracker";
import { productUrlKey } from "@/lib/format";
import { stripHtml } from "@/lib/richText";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  const metaTitle = String(product.seo?.metaTitle || "").trim() || product.title;
  const metaDescription =
    String(product.seo?.metaDescription || "").trim() ||
    stripHtml(product.shortDescription) ||
    `Shop ${product.title} at Siddhmantrit`;
  return {
    title: {
      absolute: metaTitle,
    },
    description: metaDescription,
    openGraph: {
      title: metaTitle,
      description: metaDescription,
      type: "website",
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const canonical = productUrlKey(product);
  const current = decodeURIComponent(String(slug || "")).trim().toLowerCase();

  // Always force /product/{slug} — never keep SKU or title-based URLs
  if (!canonical) notFound();
  if (current !== canonical) {
    permanentRedirect(`/product/${canonical}`);
  }

  const [related, boughtTogether, commonVideos] = await Promise.all([
    getRelatedProducts(canonical, 8),
    getBoughtTogetherProducts(canonical, 4),
    getPdpCommonVideos(),
  ]);
  const sale = product.effectiveSalePrice ?? product.salePrice;
  return (
    <>
      <ProductViewTracker
        productId={product._id}
        sku={product.sku}
        slug={canonical}
        title={product.title}
        value={sale}
      />
      <ProductDetail
        product={product}
        related={related}
        boughtTogether={boughtTogether}
        commonVideos={commonVideos}
      />
    </>
  );
}
