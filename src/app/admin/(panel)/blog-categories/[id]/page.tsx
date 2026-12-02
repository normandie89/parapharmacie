import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/ui";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/admin/action-form";
import { BilingualField, FormSection, TextField } from "@/components/admin/fields";
import { deleteBlogCategory, saveBlogCategory } from "../../blog/actions";

export const metadata: Metadata = { title: "Modifier la catégorie" };

export default async function EditBlogCategoryPage({ params }: PageProps<"/admin/blog-categories/[id]">) {
  await requireAdmin("blog");
  const { id } = await params;
  const category = await db.blogCategory.findUnique({ where: { id } });
  if (!category) notFound();
  return (
    <>
      <PageHeader
        back={{ href: "/admin/blog-categories", label: "Catégories du blog" }}
        title={category.nameFr}
        actions={
          <ConfirmButton action={deleteBlogCategory} hidden={{ id }} confirm="Supprimer cette catégorie ? Les articles resteront.">
            Supprimer
          </ConfirmButton>
        }
      />
      <ActionForm action={saveBlogCategory} className="max-w-3xl">
        <input type="hidden" name="id" value={id} />
        <FormSection title="Catégorie">
          <BilingualField label="Nom" name="name" required defaults={{ fr: category.nameFr, ar: category.nameAr }} />
          <TextField label="Slug (URL)" name="slug" defaultValue={category.slug} />
          <SubmitButton />
        </FormSection>
      </ActionForm>
    </>
  );
}
