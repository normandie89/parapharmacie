import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/admin/ui";
import { BrandForm } from "../brand-form";

export const metadata: Metadata = { title: "Nouvelle marque" };

export default async function NewBrandPage() {
  await requireAdmin("catalog");
  return (
    <>
      <PageHeader back={{ href: "/admin/brands", label: "Marques" }} title="Nouvelle marque" />
      <BrandForm />
    </>
  );
}
