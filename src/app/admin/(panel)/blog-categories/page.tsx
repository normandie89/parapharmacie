import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader, Table, Td } from "@/components/admin/ui";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { BilingualField, FormSection } from "@/components/admin/fields";
import { saveBlogCategory } from "../blog/actions";

export const metadata: Metadata = { title: "Catégories du blog" };

export default async function BlogCategoriesPage() {
  await requireAdmin("blog");
  const categories = await db.blogCategory.findMany({
    orderBy: { nameFr: "asc" },
    include: { _count: { select: { posts: true } } },
  });
  return (
    <>
      <PageHeader title="Catégories du blog" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Table head={["Nom", "Slug", "Articles"]}>
          {categories.map((c) => (
            <tr key={c.id} className="hover:bg-slate-50">
              <Td>
                <Link href={`/admin/blog-categories/${c.id}`} className="font-medium hover:underline">{c.nameFr}</Link>
                <span className="ml-2 text-xs text-slate-500" dir="rtl">{c.nameAr}</span>
              </Td>
              <Td className="text-slate-500">{c.slug}</Td>
              <Td>{c._count.posts}</Td>
            </tr>
          ))}
        </Table>
        <ActionForm action={saveBlogCategory}>
          <FormSection title="Nouvelle catégorie">
            <BilingualField label="Nom" name="name" required />
            <SubmitButton>Ajouter</SubmitButton>
          </FormSection>
        </ActionForm>
      </div>
    </>
  );
}
