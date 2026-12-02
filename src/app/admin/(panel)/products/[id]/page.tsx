import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/action-form";
import { ProductForm } from "../product-form";
import { deleteProduct } from "../actions";

export const metadata: Metadata = { title: "Modifier le produit" };

export default async function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireAdmin("catalog");
  const { id } = await params;
  const { saved } = await searchParams;
  const [product, brands, collections] = await Promise.all([
    db.product.findUnique({
      where: { id },
      include: { images: { orderBy: { sortOrder: "asc" } }, collections: { select: { id: true } } },
    }),
    db.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.collection.findMany({ orderBy: [{ sortOrder: "asc" }, { nameFr: "asc" }], select: { id: true, nameFr: true, parentId: true } }),
  ]);
  if (!product) notFound();

  return (
    <>
      <PageHeader
        back={{ href: "/admin/products", label: "Produits" }}
        title={product.nameFr}
        actions={
          <>
            {product.status === "PUBLISHED" && (
              <Link href={`/${product.slug}`} target="_blank" className="btn-secondary">
                Voir sur le site ↗
              </Link>
            )}
            <ConfirmButton
              action={deleteProduct}
              hidden={{ id: product.id }}
              confirm="Supprimer ce produit ? (S'il figure dans des commandes, il sera archivé à la place.)"
            >
              Supprimer
            </ConfirmButton>
          </>
        }
      />
      {saved && (
        <div className="mb-4 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800">
          Produit enregistré ✓
        </div>
      )}
      <ProductForm key={product.updatedAt.toISOString()} product={product} brands={brands} collections={collections} />
    </>
  );
}
