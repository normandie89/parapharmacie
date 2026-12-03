import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/admin/ui";
import { PageForm } from "../page-form";

export const metadata: Metadata = { title: "Nouvelle page" };

export default async function NewPagePage() {
  await requireAdmin("blog");
  return (
    <>
      <PageHeader back={{ href: "/admin/pages", label: "Pages" }} title="Nouvelle page" />
      <PageForm />
    </>
  );
}
