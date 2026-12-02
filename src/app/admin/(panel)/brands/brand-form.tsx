import type { Brand } from "@prisma/client";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { BilingualField, Checkbox, FormSection, ImageField, TextField } from "@/components/admin/fields";
import { saveBrand } from "./actions";

export function BrandForm({ brand }: { brand?: Brand }) {
  return (
    <ActionForm action={saveBrand} className="max-w-3xl">
      {brand && <input type="hidden" name="id" value={brand.id} />}
      <FormSection title="Marque">
        <div className="grid gap-4 md:grid-cols-2">
          <TextField label="Nom" name="name" required defaultValue={brand?.name} placeholder="ex : La Roche-Posay" />
          <TextField label="Slug (URL)" name="slug" defaultValue={brand?.slug} hint="Généré automatiquement si vide." />
        </div>
        <ImageField label="Logo" name="logo" current={brand?.logo} />
        <BilingualField
          label="Description"
          name="description"
          textarea
          rows={4}
          defaults={{ fr: brand?.descriptionFr, ar: brand?.descriptionAr }}
        />
        <div className="flex flex-col gap-2">
          <Checkbox name="featured" label="Marque mise en avant (page d'accueil)" defaultChecked={brand?.featured} />
          <Checkbox name="active" label="Visible sur le site" defaultChecked={brand?.active ?? true} />
        </div>
        <SubmitButton />
      </FormSection>
    </ActionForm>
  );
}
