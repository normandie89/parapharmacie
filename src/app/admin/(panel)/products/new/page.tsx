import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/ui";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Nouveau produit" };

export default async function NewProductPage() {
  await requireAdmin("catalog");
  const [brands, collections] = await Promise.all([
    db.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.collection.findMany({ orderBy: [{ sortOrder: "asc" }, { nameFr: "asc" }], select: { id: true, nameFr: true, parentId: true } }),
  ]);
  return (
    <>
      <PageHeader back={{ href: "/admin/products", label: "Produits" }} title="Nouveau produit" />
      <ProductForm brands={brands} collections={collections} />
    </>
  );
}
