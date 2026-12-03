import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Classic link prefetching (Partial Prefetching caused failed navigations on Vercel)
  partialPrefetching: false,
  experimental: {
    // Admin forms upload product / brand / blog images (5 MB max each)
    serverActions: { bodySizeLimit: "25mb" },
    proxyClientMaxBodySize: "25mb",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
