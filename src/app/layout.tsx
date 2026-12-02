import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { WhatsAppFab } from "@/components/layout/WhatsAppFab";
import { CartSync } from "@/components/cart/CartSync";
import { ScrollToTopOnNavigate } from "@/components/layout/ScrollToTopOnNavigate";
import { MiniCartDrawer } from "@/components/cart/MiniCartDrawer";
import { ApplyVideoSpeed } from "@/components/layout/ApplyVideoSpeed";
import { HomeKeepAlive } from "@/components/home/HomeKeepAlive";
import { GoogleTags } from "@/components/analytics/GoogleTags";
import { MetaPixel } from "@/components/analytics/MetaPixel";
import { MetaPageView } from "@/components/analytics/MetaPageView";
import { getStoreMenu, getStoreMeta } from "@/lib/api";
import {
  FACEBOOK_DOMAIN_VERIFICATION,
  GOOGLE_SITE_VERIFICATION,
} from "@/lib/analytics";
import { resolveBannerUrl } from "@/lib/format";
import { buildPageMetadata } from "@/lib/seo";

/** Default = Home SEO from Admin (meta title + description). */
export async function generateMetadata(): Promise<Metadata> {
  const base = await buildPageMetadata("home");
  return {
    ...base,
    verification: {
      google: GOOGLE_SITE_VERIFICATION,
      other: {
        "facebook-domain-verification": FACEBOOK_DOMAIN_VERIFICATION,
      },
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [meta, menu] = await Promise.all([getStoreMeta(), getStoreMenu()]);

  return (
    <html lang="en" className="h-full" data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400..700&family=Playfair+Display:wght@500;600;700&family=Source+Sans+3:ital,wght@0,400..700;1,400..700&display=swap"
          rel="stylesheet"
        />
        {/* No site favicon — blank so browsers do not show the default Next/Vercel icon */}
        <link
          rel="icon"
          href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E"
        />
      </head>
      <body className="min-h-full flex flex-col antialiased" suppressHydrationWarning>
        <GoogleTags />
        <MetaPixel />
        <Suspense fallback={null}>
          <MetaPageView />
        </Suspense>
        <SiteHeader
          menu={menu}
          logoSrc={resolveBannerUrl(meta?.logoUrl) || ""}
          headerBar={meta?.headerBar}
        />
        <CartSync />
        <ScrollToTopOnNavigate />
        <MiniCartDrawer />
        <ApplyVideoSpeed rate={Number(meta?.videoSpeed?.rate) || 1} />
        <main>
          <HomeKeepAlive />
          {children}
        </main>
        <SiteFooter support={meta?.support} />
        <WhatsAppFab />
      </body>
    </html>
  );
}
