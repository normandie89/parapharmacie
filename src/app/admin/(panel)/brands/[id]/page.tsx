import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/action-form";
import { BrandForm } from "../brand-form";
import { deleteBrand } from "../actions";

export const metadata: Metadata = { title: "Modifier la marque" };

export default async function EditBrandPage({ params }: PageProps<"/admin/brands/[id]">) {
  await requireAdmin("catalog");
  const { id } = await params;
  const brand = await db.brand.findUnique({ where: { id } });
  if (!brand) notFound();
  return (
    <>
      <PageHeader
        back={{ href: "/admin/brands", label: "Marques" }}
        title={brand.name}
        actions={
          <ConfirmButton action={deleteBrand} hidden={{ id }} confirm="Supprimer cette marque ? Les produits resteront, sans marque.">
            Supprimer
          </ConfirmButton>
        }
      />
      <BrandForm key={brand.updatedAt.toISOString()} brand={brand} />
    </>
  );
}
