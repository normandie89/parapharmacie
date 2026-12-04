import type { Collection } from "@prisma/client";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { COLLECTION_ICONS } from "@/lib/collection-icons";
import { CollectionIcon } from "@/components/collection-icon";
import { ESPACES, ESPACE_INFO } from "@/lib/espaces";
import { BilingualField, Checkbox, Field, FormSection, ImageField, SelectField, TextArea, TextField } from "@/components/admin/fields";
import { saveCollection } from "./actions";

export function CollectionForm({
  collection,
  parents,
  products,
}: {
  collection?: Collection & { products: { id: string }[] };
  parents: Pick<Collection, "id" | "nameFr">[];
  products: { id: string; nameFr: string; status: string }[];
}) {
  return (
    <ActionForm action={saveCollection}>
      {collection && <input type="hidden" name="id" value={collection.id} />}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <FormSection title="Collection">
            <BilingualField label="Nom" name="name" required defaults={{ fr: collection?.nameFr, ar: collection?.nameAr }} />
            <BilingualField
              label="Description courte"
              name="description"
              textarea
              rows={3}
              defaults={{ fr: collection?.descriptionFr, ar: collection?.descriptionAr }}
              hint="2 ou 3 phrases, affichées en haut de la page de la collection."
            />
            <BilingualField
              label="Texte long"
              name="content"
              textarea
              rows={12}
              defaults={{ fr: collection?.contentFr, ar: collection?.contentAr }}
              hint="Affiché en bas de la page, après les produits (conseils, guide d'achat, SEO). Ligne vide = nouveau paragraphe, « ## » = sous-titre, « - » = liste, [texte](/adresse) = lien, **texte** = gras."
            />
            <ImageField label="Image / bannière" name="image" current={collection?.image} />
            <fieldset>
              <legend className="mb-1 block text-sm font-medium text-slate-700">Icône (menu du catalogue)</legend>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                {Object.entries(COLLECTION_ICONS).map(([key, icon]) => (
                  <label key={key} title={icon.label} className="cursor-pointer">
                    <input type="radio" name="icon" value={key} defaultChecked={(collection?.icon ?? "cross") === key} className="peer sr-only" />
                    <span className="flex flex-col items-center gap-1 rounded-lg border border-slate-300 px-1 py-2 text-center text-[10px] leading-tight text-slate-600 transition hover:border-black peer-checked:border-black peer-checked:bg-black peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-black/30">
                      <CollectionIcon name={key} size={24} />
                      {icon.label}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </FormSection>

          <FormSection title="Produits de la collection" description="Un produit peut appartenir à plusieurs collections.">
            <Field label="Produits" hint="Ctrl / Cmd + clic pour en sélectionner plusieurs. Vous pouvez aussi choisir les collections depuis la fiche produit.">
              <select name="productIds" multiple defaultValue={collection?.products.map((p) => p.id) ?? []} className="input h-72">
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nameFr}
                    {p.status !== "PUBLISHED" ? " (non publié)" : ""}
                  </option>
                ))}
              </select>
            </Field>
          </FormSection>

          <FormSection title="SEO">
            <TextField
              label="Slug (URL)"
              name="slug"
              defaultValue={collection?.slug}
              hint="La collection sera accessible à l'adresse : votresite.ma/slug — généré à partir du nom si vide."
            />
            <TextField label="Titre SEO" name="metaTitle" defaultValue={collection?.metaTitle ?? ""} maxLength={70} />
            <TextArea label="Meta description" name="metaDescription" rows={2} defaultValue={collection?.metaDescription ?? ""} maxLength={170} />
          </FormSection>
        </div>

        <div className="space-y-6">
          <FormSection title="Publication">
            <div className="flex flex-col gap-2">
              <Checkbox name="active" label="Visible sur le site" defaultChecked={collection?.active ?? true} />
              <Checkbox name="showOnHome" label="Afficher sur l'accueil (carrousel de produits)" defaultChecked={collection?.showOnHome} />
            </div>
            <TextField label="Ordre d'affichage" name="sortOrder" type="number" defaultValue={collection?.sortOrder ?? 0} />
            <SubmitButton className="btn-primary w-full">{collection ? "Enregistrer" : "Créer la collection"}</SubmitButton>
          </FormSection>
          <FormSection title="Organisation">
            <SelectField
              label="Espace"
              name="espace"
              defaultValue={collection?.espace ?? "PATIENT"}
              options={ESPACES.map((e) => ({ value: e, label: ESPACE_INFO[e].fr }))}
              hint="Groupe du menu « Produits » (espace patient, médecin ou clinique). L'adresse de la collection ne change pas."
            />
            <SelectField
              label="Collection parente"
              name="parentId"
              defaultValue={collection?.parentId ?? ""}
              placeholder="— Aucune (collection principale) —"
              options={parents.filter((p) => p.id !== collection?.id).map((p) => ({ value: p.id, label: p.nameFr }))}
            />
          </FormSection>
        </div>
      </div>
    </ActionForm>
  );
}
