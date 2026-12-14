import type { NextConfig } from "next";

// Security headers on every response
const csp = [
  "default-src 'self'",
  // Next.js needs inline scripts (page data); no other website may run scripts here
  // Google Tag Manager (turned on in Admin > Paramètres) loads its scripts from Google
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://*.google-analytics.com" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""),
  "style-src 'self' 'unsafe-inline'",
  // Product images can come from image storage (Vercel Blob) or old addresses typed in the admin
  "img-src 'self' data: blob: https:",
  "media-src 'self' https:",
  "font-src 'self' data:",
  "connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com",
  // Videos and maps embedded in an "HTML" block (same list as EMBED_HOSTS in src/lib/sanitize.ts)
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com https://www.google.com https://maps.google.com https://www.googletagmanager.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  // Browsers remember to use HTTPS only (2 years). Subdomains are not included on purpose.
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Admin pages and their data are never stored by browsers or shared caches
      { source: "/admin/:path*", headers: [{ key: "Cache-Control", value: "no-store" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
  // Classic link prefetching (Partial Prefetching caused failed navigations on Vercel)
  partialPrefetching: false,
  experimental: {
    // Admin forms upload product / brand / blog images (5 MB max each)
    serverActions: { bodySizeLimit: "25mb" },
    proxyClientMaxBodySize: "25mb",
  },
};

export default nextConfig;
