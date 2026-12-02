import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/action-form";
import { CollectionForm } from "../collection-form";
import { deleteCollection } from "../actions";

export const metadata: Metadata = { title: "Modifier la collection" };

export default async function EditCollectionPage({ params, searchParams }: PageProps<"/admin/collections/[id]">) {
  await requireAdmin("catalog");
  const { id } = await params;
  const { saved } = await searchParams;
  const [collection, parents, products] = await Promise.all([
    db.collection.findUnique({ where: { id }, include: { products: { select: { id: true } } } }),
    db.collection.findMany({ where: { parentId: null }, orderBy: { nameFr: "asc" }, select: { id: true, nameFr: true } }),
    db.product.findMany({ where: { status: { not: "ARCHIVED" } }, orderBy: { nameFr: "asc" }, select: { id: true, nameFr: true, status: true } }),
  ]);
  if (!collection) notFound();
  return (
    <>
      <PageHeader
        back={{ href: "/admin/collections", label: "Collections" }}
        title={collection.nameFr}
        actions={
          <>
            {collection.active && (
              <Link href={`/${collection.slug}`} target="_blank" className="btn-secondary">Voir sur le site ↗</Link>
            )}
            <ConfirmButton action={deleteCollection} hidden={{ id }} confirm="Supprimer cette collection ? Les produits ne seront pas supprimés.">
              Supprimer
            </ConfirmButton>
          </>
        }
      />
      {saved && (
        <div className="mb-4 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800">Collection enregistrée ✓</div>
      )}
      <CollectionForm key={collection.updatedAt.toISOString()} collection={collection} parents={parents} products={products} />
    </>
  );
}
