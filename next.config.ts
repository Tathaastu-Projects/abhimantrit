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
  // Old URLs → canonical paths (intentions lowercase, categories without /shop)
  async redirects() {
    const intentions = [
      "Peace",
      "Wealth",
      "Health",
      "Protection",
      "Relationship",
      "Success",
      "Spirituality",
      "Love",
    ];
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
      ...intentions.map((name) => ({
        source: `/intention/${name}`,
        destination:
          name === "Love" || name === "Relationship"
            ? "/intention/relationship"
            : `/intention/${name.toLowerCase()}`,
        permanent: true,
      })),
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
