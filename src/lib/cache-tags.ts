// Cache tags used by the storefront queries (src/lib/store.ts).
// Admin actions call updateTag(TAGS.x) after a change so the site updates instantly.
export const TAGS = {
  products: "products",
  collections: "collections",
  brands: "brands",
  blog: "blog",
  settings: "settings",
  pages: "pages",
  reviews: "reviews",
} as const;
