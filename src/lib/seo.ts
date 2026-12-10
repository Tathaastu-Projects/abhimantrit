import type { Metadata } from "next";
import { getStoreMeta } from "@/lib/api";
import { getSiteUrl } from "@/lib/site";
import type { PageSeo } from "@/types/product";

const FALLBACK: Record<string, PageSeo> = {
  home: {
    metaTitle: "Siddhmantrit by Tathasstu | Energised Rudraksha & Gemstones.",
    metaDescription:
      "Shop Energised Gemstones & Rudraksha by Siddhmantrit by Tathasstu. Explore X-ray and lab certified crystal bracelets, crystal anklets, tumbles, crrystal trees and more. Shop now.",
  },
  shop: {
    metaTitle: "Shop | Siddhmantrit by Tathasstu",
    metaDescription:
      "Shop energised Rudraksha, gemstones, crystal bracelets, anklets, tumbles, trees and more — X-ray & lab certified.",
  },
  about: {
    metaTitle: "About Us | Siddhmantrit by Tathasstu",
    metaDescription:
      "About Siddhmantrit by Tathasstu — energised crystals and Rudraksha curated by Dr. Priyanka Singh.",
  },
  blog: {
    metaTitle: "Blog | Siddhmantrit by Tathasstu",
    metaDescription: "Guides, rituals and stories on Rudraksha, gemstones and spiritual jewellery.",
  },
  contact: {
    metaTitle: "Contact | Siddhmantrit by Tathasstu",
    metaDescription: "Contact Siddhmantrit by Tathasstu for product guidance and support.",
  },
  cart: {
    metaTitle: "Cart | Siddhmantrit by Tathasstu",
    metaDescription: "Your Siddhmantrit shopping cart.",
  },
  account: {
    metaTitle: "Account | Siddhmantrit by Tathasstu",
    metaDescription: "Sign in to your Siddhmantrit account.",
  },
  shipping: {
    metaTitle: "Shipping & Delivery Policy | Siddhmantrit by Tathasstu",
    metaDescription: "Order processing, delivery timelines, and shipping for Siddhmantrit by Tathasstu.",
  },
  refund: {
    metaTitle: "Refund, Return & Replacement Policy | Siddhmantrit by Tathasstu",
    metaDescription: "Cancellations, returns, replacements, and refunds for Siddhmantrit by Tathasstu.",
  },
  privacy: {
    metaTitle: "Privacy Policy | Siddhmantrit by Tathasstu",
    metaDescription: "How Siddhmantrit by Tathasstu collects, uses, and protects your personal information.",
  },
  terms: {
    metaTitle: "Terms & Conditions | Siddhmantrit by Tathasstu",
    metaDescription: "Terms and conditions of use and sale for Siddhmantrit by Tathasstu.",
  },
  "crystal-bracelets": {
    metaTitle: "Crystal Bracelets | Siddhmantrit by Tathasstu",
    metaDescription:
      "Shop energised Crystal Bracelets from Siddhmantrit by Tathasstu — X-ray & lab certified. Explore our crystal bracelets collection and shop now.",
  },
  rudraksha: {
    metaTitle: "Rudraksha | Siddhmantrit by Tathasstu",
    metaDescription:
      "Shop energised Rudraksha from Siddhmantrit by Tathasstu — X-ray & lab certified. Explore our rudraksha collection and shop now.",
  },
  "crystal-anklets": {
    metaTitle: "Crystal Anklets | Siddhmantrit by Tathasstu",
    metaDescription:
      "Shop energised Crystal Anklets from Siddhmantrit by Tathasstu — X-ray & lab certified. Explore our crystal anklets collection and shop now.",
  },
  tumbles: {
    metaTitle: "Tumbles | Siddhmantrit by Tathasstu",
    metaDescription:
      "Shop energised Tumbles from Siddhmantrit by Tathasstu — X-ray & lab certified. Explore our tumbles collection and shop now.",
  },
  "crystal-trees": {
    metaTitle: "Crystal Trees | Siddhmantrit by Tathasstu",
    metaDescription:
      "Shop energised Crystal Trees from Siddhmantrit by Tathasstu — X-ray & lab certified. Explore our crystal trees collection and shop now.",
  },
  pyramids: {
    metaTitle: "Pyramids | Siddhmantrit by Tathasstu",
    metaDescription:
      "Shop energised Pyramids from Siddhmantrit by Tathasstu — X-ray & lab certified. Explore our pyramids collection and shop now.",
  },
  "loose-stones": {
    metaTitle: "Loose Stones | Siddhmantrit by Tathasstu",
    metaDescription:
      "Shop energised Loose Stones from Siddhmantrit by Tathasstu — X-ray & lab certified. Explore our loose stones collection and shop now.",
  },
  mala: {
    metaTitle: "Mala | Siddhmantrit by Tathasstu",
    metaDescription:
      "Shop energised Mala from Siddhmantrit by Tathasstu — X-ray & lab certified. Explore our mala collection and shop now.",
  },
  "photo-frames": {
    metaTitle: "Photo Frames | Siddhmantrit by Tathasstu",
    metaDescription:
      "Shop energised Photo Frames from Siddhmantrit by Tathasstu — X-ray & lab certified. Explore our photo frames collection and shop now.",
  },
};

export async function getPageSeo(pageKey: string): Promise<PageSeo> {
  const fallback = FALLBACK[pageKey] || FALLBACK.home;
  try {
    const meta = await getStoreMeta({ fresh: true });
    const fromApi = meta?.seo?.[pageKey];
    return {
      metaTitle: fromApi?.metaTitle?.trim() || fallback.metaTitle,
      metaDescription: fromApi?.metaDescription?.trim() || fallback.metaDescription,
    };
  } catch {
    return fallback;
  }
}

export async function buildPageMetadata(pageKey: string, path?: string): Promise<Metadata> {
  const seo = await getPageSeo(pageKey);
  const title = seo.metaTitle || FALLBACK.home.metaTitle!;
  const description = seo.metaDescription || FALLBACK.home.metaDescription!;
  return {
    metadataBase: new URL(getSiteUrl()),
    title: {
      absolute: title,
    },
    description,
    // Clean canonical URL: filtered / sorted / paginated versions point back to it
    ...(path ? { alternates: { canonical: path } } : {}),
    openGraph: {
      title,
      description,
      siteName: "Siddhmantrit by Tathasstu",
      type: "website",
      url: path ? `${getSiteUrl()}${path}` : getSiteUrl(),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}
