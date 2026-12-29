// Storefront data access. Every function is cached and tagged:
// admin actions call updateTag(...) so changes appear on the site immediately.
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { TAGS } from "./cache-tags";
import { toNumber } from "./utils";
import { parseBlocks } from "./page-blocks";

const productCard = {
  id: true,
  slug: true,
  nameFr: true,
  nameAr: true,
  price: true,
  salePrice: true,
  priceOnRequest: true,
  stock: true,
  isNew: true,
  volume: true,
  brand: { select: { name: true, slug: true } },
  images: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 },
} satisfies Prisma.ProductSelect;

type RawCard = Prisma.ProductGetPayload<{ select: typeof productCard }>;

// Prisma Decimal objects can't be cached / sent to the browser: convert to numbers
function toCard(p: RawCard) {
  return {
    id: p.id,
    slug: p.slug,
    nameFr: p.nameFr,
    nameAr: p.nameAr,
    price: toNumber(p.price),
    salePrice: p.salePrice ? toNumber(p.salePrice) : null,
    priceOnRequest: p.priceOnRequest,
    stock: p.stock,
    isNew: p.isNew,
    volume: p.volume,
    brand: p.brand,
    image: p.images[0]?.url ?? null,
  };
}
export type ProductCardData = ReturnType<typeof toCard>;

const visibleProduct: Prisma.ProductWhereInput = { status: "PUBLISHED" };

export async function getFeaturedProducts(limit = 8) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  const rows = await db.product.findMany({
    where: { ...visibleProduct, featured: true },
    orderBy: { updatedAt: "desc" },
    take: limit,
    select: productCard,
  });
  if (rows.length >= limit) return rows.map(toCard);
  // Not enough featured products: complete with branded products that have a photo, then the latest ones
  const taken = rows.map((r) => r.id);
  const branded = await db.product.findMany({
    where: { ...visibleProduct, id: { notIn: taken }, brandId: { not: null }, images: { some: {} } },
    orderBy: [{ priceOnRequest: "asc" }, { createdAt: "desc" }],
    take: limit - rows.length,
    select: productCard,
  });
  const more = [...rows, ...branded];
  if (more.length < limit) {
    more.push(
      ...(await db.product.findMany({
        where: { ...visibleProduct, id: { notIn: more.map((r) => r.id) } },
        orderBy: { createdAt: "desc" },
        take: limit - more.length,
        select: productCard,
      })),
    );
  }
  return more.map(toCard);
}

export type SortOption = "featured" | "price-asc" | "price-desc" | "name" | "newest";
export type ProductFilters = { q?: string; collection?: string; brand?: string; sort?: SortOption; page?: number };
export const PRODUCTS_PER_PAGE = 24;

const ORDER: Record<SortOption, Prisma.ProductOrderByWithRelationInput[]> = {
  featured: [{ featured: "desc" }, { createdAt: "desc" }],
  newest: [{ createdAt: "desc" }],
  "price-asc": [{ price: "asc" }],
  "price-desc": [{ price: "desc" }],
  name: [{ nameFr: "asc" }],
};

/** false while every product is "Prix à confirmer": sorting by price would then change nothing */
export async function hasPricedProducts() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  return (await db.product.count({ where: { ...visibleProduct, priceOnRequest: false } })) > 0;
}

export async function searchProducts({ q, collection, brand, sort = "featured", page = 1 }: ProductFilters) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  const where: Prisma.ProductWhereInput = {
    ...visibleProduct,
    ...(brand && { brand: { slug: brand, active: true } }),
    ...(collection && {
      collections: { some: { OR: [{ slug: collection }, { parent: { slug: collection } }] } },
    }),
    ...(q && {
      OR: [
        { nameFr: { contains: q } },
        { nameAr: { contains: q } },
        { brand: { name: { contains: q } } },
      ],
    }),
  };
  const [rows, total] = await Promise.all([
    db.product.findMany({
      where,
      orderBy: ORDER[sort] ?? ORDER.featured,
      skip: (page - 1) * PRODUCTS_PER_PAGE,
      take: PRODUCTS_PER_PAGE,
      select: productCard,
    }),
    db.product.count({ where }),
  ]);
  return { products: rows.map(toCard), total, pageCount: Math.ceil(total / PRODUCTS_PER_PAGE) };
}

export async function getProduct(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  const p = await db.product.findFirst({
    where: { slug, ...visibleProduct },
    include: {
      brand: { select: { name: true, slug: true } },
      images: { orderBy: { sortOrder: "asc" }, select: { url: true } },
      collections: { where: { active: true }, select: { id: true, slug: true, nameFr: true, nameAr: true } },
    },
  });
  if (!p) return null;
  const related = await db.product.findMany({
    where: {
      ...visibleProduct,
      id: { not: p.id },
      OR: [
        { collections: { some: { id: { in: p.collections.map((c) => c.id) } } } },
        ...(p.brandId ? [{ brandId: p.brandId }] : []),
      ],
    },
    take: 10,
    select: productCard,
  });
  return {
    ...p,
    price: toNumber(p.price),
    salePrice: p.salePrice ? toNumber(p.salePrice) : null,
    image: p.images[0]?.url ?? null,
    related: related.map(toCard),
  };
}

export async function getCollections() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.collections);
  return db.collection.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: "asc" }, { nameFr: "asc" }],
    select: { id: true, slug: true, nameFr: true, nameAr: true, image: true, parentId: true, descriptionFr: true, descriptionAr: true, icon: true, espace: true, _count: { select: { products: { where: visibleProduct } } } },
  });
}

/** Collections marked "show on home", each with its first products (home page rails). */
export async function getHomeCollections() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.collections, TAGS.products);
  const rows = await db.collection.findMany({
    where: { active: true, showOnHome: true },
    orderBy: [{ sortOrder: "asc" }, { nameFr: "asc" }],
    select: {
      id: true,
      slug: true,
      nameFr: true,
      nameAr: true,
      descriptionFr: true,
      descriptionAr: true,
      products: { where: visibleProduct, take: 12, orderBy: [{ featured: "desc" }, { createdAt: "desc" }], select: productCard },
    },
  });
  return rows.filter((r) => r.products.length > 0).map((r) => ({ ...r, products: r.products.map(toCard) }));
}

export async function getCollection(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.collections);
  return db.collection.findFirst({
    where: { slug, active: true },
    include: {
      parent: { select: { slug: true, nameFr: true, nameAr: true } },
      children: { where: { active: true }, orderBy: { sortOrder: "asc" }, select: { slug: true, nameFr: true, nameAr: true } },
    },
  });
}

/** x.com/{slug} can be a collection or a product. */
export async function resolveSlug(slug: string): Promise<"collection" | "product" | "page" | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.collections, TAGS.products, TAGS.pages);
  const [c, p, page] = await Promise.all([
    db.collection.findFirst({ where: { slug, active: true }, select: { id: true } }),
    db.product.findFirst({ where: { slug, ...visibleProduct }, select: { id: true } }),
    db.page.findFirst({ where: { slug, status: "PUBLISHED" }, select: { id: true } }),
  ]);
  return c ? "collection" : p ? "product" : page ? "page" : null;
}

// ─────────── Custom pages (page builder) ───────────

export async function getPage(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.pages);
  const page = await db.page.findFirst({ where: { slug, status: "PUBLISHED" } });
  if (!page) return null;
  return { ...page, blocks: parseBlocks(page.blocks) };
}

/** Published pages whose address starts with prefix (block "Liens vers des pages"). */
export async function getPageLinks(prefix: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.pages);
  if (!prefix.trim()) return [];
  return db.page.findMany({
    where: { status: "PUBLISHED", slug: { startsWith: prefix.trim() } },
    select: { slug: true, titleFr: true, titleAr: true },
    orderBy: { titleFr: "asc" },
  });
}

/** Same as getPage, whatever the status: only for the admin preview, never cached. */
export async function getPagePreview(slug: string) {
  const page = await db.page.findUnique({ where: { slug } });
  return page ? { ...page, blocks: parseBlocks(page.blocks) } : null;
}

export async function getFooterPages() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.pages);
  return db.page.findMany({
    where: { status: "PUBLISHED", showInFooter: true },
    orderBy: { titleFr: "asc" },
    select: { slug: true, titleFr: true, titleAr: true },
  });
}

/** Products of a page-builder "products" block */
export async function getBlockProducts(source: "featured" | "collection" | "manual", value: string, limit: number) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products, TAGS.collections);
  if (source === "featured") return getFeaturedProducts(limit);
  if (source === "collection") {
    if (!value) return [];
    const rows = await db.product.findMany({
      where: { ...visibleProduct, collections: { some: { slug: value } } },
      orderBy: [{ featured: "desc" }, { updatedAt: "desc" }],
      take: limit,
      select: productCard,
    });
    return rows.map(toCard);
  }
  const slugs = value.split(",").map((s) => s.trim()).filter(Boolean).slice(0, limit);
  if (slugs.length === 0) return [];
  const rows = await db.product.findMany({ where: { ...visibleProduct, slug: { in: slugs } }, select: productCard });
  return slugs.flatMap((s) => rows.filter((r) => r.slug === s)).map(toCard);
}

export async function getBrands(featuredOnly = false) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.brands, TAGS.products);
  // A brand without any published product is hidden (its "Voir les produits" would be empty)
  return db.brand.findMany({
    where: { active: true, products: { some: visibleProduct }, ...(featuredOnly && { featured: true }) },
    orderBy: { name: "asc" },
    select: { id: true, slug: true, name: true, logo: true, descriptionFr: true, descriptionAr: true },
  });
}

// Scheduled posts appear once their date has passed (within the cache lifetime: max ~1 hour)
const visiblePost = (): Prisma.BlogPostWhereInput => ({ status: "PUBLISHED", publishedAt: { lte: new Date() } });

export async function getPosts(limit?: number) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.blog);
  const rows = await db.blogPost.findMany({
    where: visiblePost(),
    orderBy: { publishedAt: "desc" },
    take: limit,
    select: {
      id: true,
      slug: true,
      titleFr: true,
      titleAr: true,
      excerptFr: true,
      excerptAr: true,
      contentFr: true,
      contentAr: true,
      coverImage: true,
      publishedAt: true,
      category: { select: { slug: true, nameFr: true, nameAr: true } },
    },
  });
  // Reading time (about 200 words a minute) instead of the full text
  const minutes = (text: string) => Math.max(1, Math.round(text.split(/\s+/).length / 200));
  return rows.map(({ contentFr, contentAr, ...p }) => ({ ...p, minutesFr: minutes(contentFr), minutesAr: minutes(contentAr) }));
}

export async function getPost(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.blog, TAGS.products);
  const post = await db.blogPost.findFirst({
    where: { slug, ...visiblePost() },
    include: {
      category: { select: { nameFr: true, nameAr: true } },
      products: { where: visibleProduct, select: productCard },
    },
  });
  if (!post) return null;
  return { ...post, products: post.products.map(toCard) };
}

/** Photos and names of the products linked in an article's text (shown next to the links). */
export async function getLinkedProducts(slugs: string[]) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  if (slugs.length === 0) return [];
  return db.product.findMany({
    where: { ...visibleProduct, slug: { in: slugs } },
    select: { slug: true, images: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 } },
  });
}

/** Same as getPost, whatever the status (drafts, scheduled): only for the admin preview, never cached. */
export async function getPostPreview(slug: string) {
  const post = await db.blogPost.findUnique({
    where: { slug },
    include: {
      category: { select: { nameFr: true, nameAr: true } },
      products: { where: visibleProduct, select: productCard },
    },
  });
  if (!post) return null;
  return { ...post, products: post.products.map(toCard) };
}
