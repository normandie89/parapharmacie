import { db } from "@/lib/db";
import type { Block } from "@/lib/page-blocks";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { BilingualField, Checkbox, FormSection, SelectField, TextArea, TextField } from "@/components/admin/fields";
import { BlockEditor } from "@/components/admin/block-editor";
import { savePage, uploadPageImage } from "./actions";

export type PageFormData = {
  id: string;
  titleFr: string;
  titleAr: string;
  slug: string;
  status: "DRAFT" | "PUBLISHED";
  showInFooter: boolean;
  metaTitle: string | null;
  metaDescription: string | null;
  blocks: Block[];
};

export async function PageForm({ page }: { page?: PageFormData }) {
  const collections = await db.collection.findMany({ orderBy: { nameFr: "asc" }, select: { slug: true, nameFr: true } });
  return (
    <ActionForm action={savePage}>
      {page && <input type="hidden" name="id" value={page.id} />}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-6">
          <FormSection title="Page">
            <BilingualField label="Titre" name="title" required defaults={{ fr: page?.titleFr, ar: page?.titleAr }} />
            <TextField
              label="Adresse (slug)"
              name="slug"
              defaultValue={page?.slug}
              placeholder="a-propos"
              hint="La page sera visible sur votresite.ma/{slug}. Laissez vide pour la générer depuis le titre. Si vous la changez, l'ancienne adresse est redirigée automatiquement (301)."
            />
          </FormSection>
          <BlockEditor initial={page?.blocks ?? []} collections={collections} upload={uploadPageImage} />
        </div>
        <div className="space-y-6">
          <FormSection title="Publication">
            <SelectField
              label="Statut"
              name="status"
              defaultValue={page?.status ?? "DRAFT"}
              options={[
                { value: "DRAFT", label: "Brouillon" },
                { value: "PUBLISHED", label: "Publiée" },
              ]}
            />
            <Checkbox name="showInFooter" label="Lien dans le pied de page" defaultChecked={page?.showInFooter} />
            <SubmitButton className="btn-primary w-full" />
          </FormSection>
          <FormSection title="SEO (Google)">
            <TextField label="Meta title" name="metaTitle" defaultValue={page?.metaTitle ?? ""} maxLength={70} />
            <TextArea label="Meta description" name="metaDescription" defaultValue={page?.metaDescription ?? ""} rows={3} maxLength={170} />
          </FormSection>
        </div>
      </div>
    </ActionForm>
  );
}
