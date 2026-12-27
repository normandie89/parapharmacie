import type { Locale } from "@/i18n/config";

/**
 * Public URLs:
 *   French  -> x.com/{path}      (no prefix)
 *   Arabic  -> x.com/ar/{path}
 * Collections and products live at the root: x.com/{slug}
 */
export function href(locale: Locale, path = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (locale === "fr") return clean;
  return clean === "/" ? "/ar" : `/ar${clean}`;
}

/** Fixed pages of the site: a product or collection can't use these slugs. */
export const RESERVED_SLUGS = [
  "ar",
  "fr",
  "admin",
  "api",
  "uploads",
  "catalogue",
  "blog",
  "contact",
  "panier",
  "marques",
  "introuvable",
  "sitemap.xml",
  "robots.txt",
] as const;
