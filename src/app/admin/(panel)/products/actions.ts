"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { ProductStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { bool, int, isUniqueError, optStr, price, str } from "@/lib/form";
import { hasFile, saveImage, UploadError } from "@/lib/storage";
import { slugify } from "@/lib/utils";
import { checkRootSlug } from "@/lib/slugs";
import { recordSlugChange } from "@/lib/redirects";
import { TAGS } from "@/lib/cache-tags";
import type { ActionState } from "@/components/admin/action-form";

export async function saveProduct(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("catalog");
  const id = str(fd, "id") || null;

  const nameFr = str(fd, "nameFr");
  const nameAr = str(fd, "nameAr");
  if (!nameFr || !nameAr) return { error: "Le nom (FR et AR) est obligatoire." };

  const slug = slugify(str(fd, "slug") || nameFr);
  if (!slug) return { error: "Slug invalide." };
  const slugError = await checkRootSlug(slug, { productId: id });
  if (slugError) return { error: slugError };
  const oldSlug = id ? (await db.product.findUnique({ where: { id }, select: { slug: true } }))?.slug : null;

  const priceOnRequest = bool(fd, "priceOnRequest");
  const p = price(fd, "price") ?? (priceOnRequest ? 0 : null);
  const sale = price(fd, "salePrice");
  if (p === null || Number.isNaN(p)) return { error: "Prix invalide (ou cochez « Prix sur demande »)." };
  if (Number.isNaN(sale)) return { error: "Prix promo invalide." };
  if (sale !== null && sale >= p) return { error: "Le prix promo doit être inférieur au prix normal." };

  const status = str(fd, "status") as ProductStatus;
  if (!Object.values(ProductStatus).includes(status)) return { error: "Statut invalide." };

  const collectionIds = fd.getAll("collectionIds").filter((v): v is string => typeof v === "string");
  const newFiles = fd.getAll("images").filter(hasFile);

  let uploaded: string[];
  try {
    uploaded = await Promise.all(newFiles.map(saveImage));
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }

  const data = {
    nameFr,
    nameAr,
    slug,
    sku: optStr(fd, "sku"),
    brandId: optStr(fd, "brandId"),
    price: p,
    salePrice: sale,
    priceOnRequest,
    stock: Math.max(0, int(fd, "stock")),
    lowStockThreshold: Math.max(0, int(fd, "lowStockThreshold", 5)),
    volume: optStr(fd, "volume"),
    shortDescFr: optStr(fd, "shortDescFr"),
    shortDescAr: optStr(fd, "shortDescAr"),
    descriptionFr: optStr(fd, "descriptionFr"),
    descriptionAr: optStr(fd, "descriptionAr"),
    howToUseFr: optStr(fd, "howToUseFr"),
    howToUseAr: optStr(fd, "howToUseAr"),
    ingredients: optStr(fd, "ingredients"),
    status,
    featured: bool(fd, "featured"),
    isNew: bool(fd, "isNew"),
    metaTitle: optStr(fd, "metaTitle"),
    metaDescription: optStr(fd, "metaDescription"),
  };

  let productId: string;
  try {
    if (id) {
      const removeIds = fd.getAll("removeImage").filter((v): v is string => typeof v === "string");
      const mainImage = str(fd, "mainImage");
      const lastOrder = await db.productImage.aggregate({ where: { productId: id }, _max: { sortOrder: true } });
      const start = (lastOrder._max.sortOrder ?? 0) + 1;
      await db.$transaction([
        db.product.update({
          where: { id },
          data: { ...data, collections: { set: collectionIds.map((cid) => ({ id: cid })) } },
        }),
        db.productImage.deleteMany({ where: { productId: id, id: { in: removeIds } } }),
        ...(mainImage && !removeIds.includes(mainImage)
          ? [
              db.productImage.updateMany({ where: { productId: id }, data: { sortOrder: { increment: 1 } } }),
              db.productImage.update({ where: { id: mainImage }, data: { sortOrder: 0 } }),
            ]
          : []),
        db.productImage.createMany({
          data: uploaded.map((url, i) => ({ productId: id, url, sortOrder: start + i + 1 })),
        }),
      ]);
      productId = id;
    } else {
      const created = await db.product.create({
        data: {
          ...data,
          collections: { connect: collectionIds.map((cid) => ({ id: cid })) },
          images: { create: uploaded.map((url, i) => ({ url, sortOrder: i })) },
        },
      });
      productId = created.id;
    }
  } catch (e) {
    if (isUniqueError(e)) return { error: "Ce slug ou ce SKU est déjà utilisé par un autre produit." };
    throw e;
  }

  // Old URL keeps working (301 to the new one)
  await recordSlugChange(oldSlug, slug);
  updateTag(TAGS.products);
  updateTag(TAGS.collections);
  await audit(admin, `Produit ${id ? "modifié" : "créé"} : ${nameFr}`, `/admin/products/${productId}`);
  redirect(`/admin/products/${productId}?saved=1`);
}

export async function deleteProduct(fd: FormData) {
  const admin = await requireAdmin("catalog");
  const id = str(fd, "id");
  const name = (await db.product.findUnique({ where: { id }, select: { nameFr: true } }))?.nameFr ?? id;
  const used = await db.orderItem.count({ where: { productId: id } });
  if (used > 0) {
    // Keep order history intact: archive instead of deleting
    await db.product.update({ where: { id }, data: { status: "ARCHIVED" } });
  } else {
    await db.product.delete({ where: { id } });
  }
  updateTag(TAGS.products);
  await audit(admin, used > 0 ? `Produit archivé (déjà commandé) : ${name}` : `Produit supprimé : ${name}`);
  redirect("/admin/products");
}
