import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/ui";
import { CollectionForm } from "../collection-form";

export const metadata: Metadata = { title: "Nouvelle collection" };

export default async function NewCollectionPage() {
  await requireAdmin("catalog");
  const [parents, products] = await Promise.all([
    db.collection.findMany({ where: { parentId: null }, orderBy: { nameFr: "asc" }, select: { id: true, nameFr: true } }),
    db.product.findMany({ where: { status: { not: "ARCHIVED" } }, orderBy: { nameFr: "asc" }, select: { id: true, nameFr: true, status: true } }),
  ]);
  return (
    <>
      <PageHeader back={{ href: "/admin/collections", label: "Collections" }} title="Nouvelle collection" />
      <CollectionForm parents={parents} products={products} />
    </>
  );
}
