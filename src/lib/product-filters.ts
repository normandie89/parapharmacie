import "server-only";
import type { Prisma, ProductStatus } from "@prisma/client";
import { PRODUCT_STATUS } from "./labels";

export type ProductFilters = { q: string; status?: ProductStatus; brand?: string; collection?: string };

/** Filters of the product lists (?q=&status=&brand=&collection=) */
export function readProductFilters(get: (k: string) => string | null | undefined): ProductFilters {
  const q = (get("q") ?? "").trim().slice(0, 100);
  const st = get("status") ?? "";
  return {
    q,
    status: st in PRODUCT_STATUS ? (st as ProductStatus) : undefined,
    brand: get("brand") || undefined,
    collection: get("collection") || undefined,
  };
}

export function productWhere(f: ProductFilters): Prisma.ProductWhereInput {
  return {
    ...(f.status && { status: f.status }),
    ...(f.brand && { brandId: f.brand }),
    ...(f.collection && { collections: { some: { id: f.collection } } }),
    ...(f.q && {
      OR: [
        { nameFr: { contains: f.q, mode: "insensitive" } },
        { nameAr: { contains: f.q } },
        { sku: { contains: f.q, mode: "insensitive" } },
      ],
    }),
  };
}

export function filterParams(f: ProductFilters) {
  return new URLSearchParams({
    ...(f.q && { q: f.q }),
    ...(f.status && { status: f.status }),
    ...(f.brand && { brand: f.brand }),
    ...(f.collection && { collection: f.collection }),
  });
}
