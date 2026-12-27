import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "./db";
import { TAGS } from "./cache-tags";

export function siteUrl() {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  const url = process.env.SITE_URL || (vercel ? `https://${vercel}` : "http://localhost:3000");
  return url.replace(/\/+$/, "");
}

export const SETTING_KEYS = {
  robots: "robots_txt",
  sitemapMode: "sitemap_mode", // "auto" | "custom"
  sitemapCustom: "sitemap_custom_xml",
  sitemapExtra: "sitemap_extra_urls",
} as const;

export function defaultRobots() {
  return `User-agent: *
Allow: /
Disallow: /admin
Disallow: /panier
Disallow: /ar/panier

Sitemap: ${siteUrl()}/sitemap.xml
`;
}

export async function getSettings() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.settings);
  const rows = await db.setting.findMany();
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    robots: map[SETTING_KEYS.robots] ?? null,
    sitemapMode: map[SETTING_KEYS.sitemapMode] === "custom" ? ("custom" as const) : ("auto" as const),
    sitemapCustom: map[SETTING_KEYS.sitemapCustom] ?? "",
    sitemapExtra: map[SETTING_KEYS.sitemapExtra] ?? "",
  };
}

/**
 * The text edited in Admin → SEO, with a valid sitemap line: an incomplete "Sitemap" line
 * (no address) is replaced, and the line is added when missing, so Google always finds the sitemap.
 */
export function withSitemapLine(text: string) {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const valid = (l: string) => /^\s*sitemap\s*:\s*https?:\/\/\S+/i.test(l);
  const kept = lines.filter((l) => !/^\s*sitemap\b/i.test(l) || valid(l));
  if (!kept.some(valid)) {
    while (kept.length && !kept[kept.length - 1].trim()) kept.pop();
    kept.push("", `Sitemap: ${siteUrl()}/sitemap.xml`);
  }
  return kept.join("\n").replace(/\n*$/, "\n");
}

export async function getRobotsTxt() {
  const s = await getSettings();
  return withSitemapLine(s.robots ?? defaultRobots());
}

function xmlEscape(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Sitemap generated from the database: every page in French and Arabic. */
export async function buildAutoSitemap() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products, TAGS.collections, TAGS.blog, TAGS.settings, TAGS.pages);
  const base = siteUrl();
  const [products, collections, posts, customPages, settings] = await Promise.all([
    db.product.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } }),
    db.collection.findMany({ where: { active: true }, select: { slug: true, updatedAt: true } }),
    db.blogPost.findMany({ where: { status: "PUBLISHED", publishedAt: { lte: new Date() } }, select: { slug: true, updatedAt: true } }),
    db.page.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } }),
    getSettings(),
  ]);

  const pages: { path: string; lastmod?: Date; priority: string }[] = [
    { path: "/", priority: "1.0" },
    { path: "/catalogue", priority: "0.9" },
    ...collections.map((c) => ({ path: `/${c.slug}`, lastmod: c.updatedAt, priority: "0.8" })),
    ...products.map((p) => ({ path: `/${p.slug}`, lastmod: p.updatedAt, priority: "0.7" })),
    { path: "/marques", priority: "0.6" },
    { path: "/blog", priority: "0.6" },
    ...posts.map((p) => ({ path: `/blog/${p.slug}`, lastmod: p.updatedAt, priority: "0.5" })),
    ...customPages.map((p) => ({ path: `/${p.slug}`, lastmod: p.updatedAt, priority: "0.5" })),
    { path: "/contact", priority: "0.4" },
  ];

  const url = (path: string, ar: boolean) => `${base}${ar ? (path === "/" ? "/ar" : `/ar${path}`) : path === "/" ? "" : path}`;
  const entries = pages.flatMap((p) =>
    [false, true].map((ar) => {
      const alt = `    <xhtml:link rel="alternate" hreflang="fr-MA" href="${xmlEscape(url(p.path, false))}"/>
    <xhtml:link rel="alternate" hreflang="ar-MA" href="${xmlEscape(url(p.path, true))}"/>`;
      return `  <url>
    <loc>${xmlEscape(url(p.path, ar))}</loc>
${p.lastmod ? `    <lastmod>${p.lastmod.toISOString().slice(0, 10)}</lastmod>\n` : ""}    <priority>${p.priority}</priority>
${alt}
  </url>`;
    }),
  );
  const extra = settings.sitemapExtra
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => /^https?:\/\//.test(l))
    .map((l) => `  <url>\n    <loc>${xmlEscape(l)}</loc>\n  </url>`);

  return `<?xml version="1.0" encoding="UTF-8"?>
${SITEMAP_STYLE}
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${[...entries, ...extra].join("\n")}
</urlset>
`;
}

/**
 * Makes browsers show the sitemap as a readable page (app/sitemap.css); search engines ignore it.
 * CSS rather than XSLT: Chrome no longer runs XSLT, while CSS on XML works in every browser.
 */
const SITEMAP_STYLE = '<?xml-stylesheet type="text/css" href="/sitemap.css"?>';

export async function getSitemapXml() {
  const s = await getSettings();
  if (!(s.sitemapMode === "custom" && s.sitemapCustom.trim())) return buildAutoSitemap();
  // A sitemap pasted in the admin gets the same presentation, unless it brings its own
  const custom = s.sitemapCustom.trim();
  if (custom.includes("<?xml-stylesheet")) return custom;
  return /^<\?xml[^>]*\?>/.test(custom) ? custom.replace(/^(<\?xml[^>]*\?>)/, `$1\n${SITEMAP_STYLE}`) : `${SITEMAP_STYLE}\n${custom}`;
}
