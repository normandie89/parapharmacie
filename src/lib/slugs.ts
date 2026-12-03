import "server-only";
import { db } from "./db";
import { RESERVED_SLUGS } from "./routes";

/**
 * Products, collections and pages share the same URL space (x.com/{slug}),
 * so a slug must be unique across both tables.
 * Returns an error message, or null if the slug is free.
 */
export async function checkRootSlug(
  slug: string,
  own: { productId?: string | null; collectionId?: string | null; pageId?: string | null },
) {
  if ((RESERVED_SLUGS as readonly string[]).includes(slug)) {
    return `Le slug « ${slug} » est réservé par le site. Choisissez-en un autre.`;
  }
  const [product, collection, page] = await Promise.all([
    db.product.findUnique({ where: { slug }, select: { id: true } }),
    db.collection.findUnique({ where: { slug }, select: { id: true } }),
    db.page.findUnique({ where: { slug }, select: { id: true } }),
  ]);
  if (product && product.id !== own.productId) return `Le slug « ${slug} » est déjà utilisé par un produit.`;
  if (collection && collection.id !== own.collectionId) return `Le slug « ${slug} » est déjà utilisé par une collection.`;
  if (page && page.id !== own.pageId) return `Le slug « ${slug} » est déjà utilisé par une page.`;
  return null;
}
