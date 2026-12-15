import type { NextConfig } from "next";

const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

function hostFrom(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

function protocolFrom(url: string): "http" | "https" {
  try {
    return new URL(url).protocol === "https:" ? "https" : "http";
  } catch {
    return "http";
  }
}

const hostname = apiUrl ? hostFrom(apiUrl) : "";

const remotePatterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
  { protocol: "https", hostname: "res.cloudinary.com", pathname: "/**" },
  { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
  { protocol: "https", hostname: "cdn.shopify.com", pathname: "/**" },
];

if (hostname) {
  remotePatterns.push({
    protocol: protocolFrom(apiUrl!),
    hostname,
    pathname: "/**",
  });
}

const nextConfig: NextConfig = {
  // Required when `next dev` is exposed via nginx on the real domain.
  // Without this, client JS may not hydrate → Add to Cart / banners / buttons stop working.
  allowedDevOrigins: [
    "abhimantritstore.com",
    "www.abhimantritstore.com",
    "admin.abhimantritstore.com",
  ],
  // Keep visited routes (esp. home) warm so product → home does not refetch RSC every time
  experimental: {
    staleTimes: {
      dynamic: 180,
      static: 300,
    },
  },
  turbopack: {
    root: process.cwd(),
  },
  images: {
    remotePatterns,
  },
  // Old URLs → canonical paths (categories without /shop).
  // Intention PascalCase→lowercase must NOT live here: Next matches redirects
  // case-insensitively, so /intention/Peace → /intention/peace loops forever
  // when the request is already /intention/peace. Case fixes are in the page.
  async redirects() {
    const categories = [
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
    ];
    return [
      {
        source: "/intention/Love",
        destination: "/intention/relationship",
        permanent: false,
      },
      {
        source: "/intention/love",
        destination: "/intention/relationship",
        permanent: false,
      },
      ...categories.map((slug) => ({
        source: `/shop/${slug}`,
        destination: `/${slug}`,
        permanent: true,
      })),
      {
        source: "/shop/:category",
        destination: "/:category",
        permanent: true,
      },
    ];
  },
  // Serve backend media from the storefront origin so logo/images work on
  // localhost and LAN IPs (avoids broken localhost:3024 img URLs in the browser).
  async rewrites() {
    if (!apiUrl) return [];
    const base = apiUrl.replace(/\/$/, "");
    return [
      {
        source: "/uploads/:path*",
        destination: `${base}/uploads/:path*`,
      },
      {
        // Browser calls same-origin /api/store/* (avoids CORS "Failed to fetch" on checkout/pay)
        source: "/api/store/:path*",
        destination: `${base}/api/store/:path*`,
      },
    ];
  },
};

export default nextConfig;
