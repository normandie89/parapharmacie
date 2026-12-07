import type { BlogCategory, BlogPost } from "@prisma/client";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { BilingualField, Field, FormSection, ImageField, RichTextField, SelectField, TextArea, TextField } from "@/components/admin/fields";
import { BlockEditor } from "@/components/admin/block-editor";
import { db } from "@/lib/db";
import { POST_STATUS, options } from "@/lib/labels";
import { ARTICLE_BLOCKS, parseBlocks } from "@/lib/page-blocks";
import { uploadPageImage } from "../pages/actions";
import { savePost } from "./actions";

const FORMAT_HINT = "Placez le curseur sur une ligne puis choisissez H2, H3 ou H4 pour en faire un titre. Sélectionnez du texte pour le mettre en gras, en italique ou en lien.";

function toDateInput(d: Date | null | undefined) {
  return d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "";
}

export async function PostForm({
  post,
  categories,
  products,
}: {
  post?: BlogPost & { products: { id: string }[] };
  categories: Pick<BlogCategory, "id" | "nameFr">[];
  products: { id: string; nameFr: string }[];
}) {
  const linked = post?.products.map((p) => p.id) ?? [];
  const collections = await db.collection.findMany({ orderBy: { nameFr: "asc" }, select: { slug: true, nameFr: true } });
  return (
    <ActionForm action={savePost}>
      {post && <input type="hidden" name="id" value={post.id} />}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <FormSection title="Contenu">
            <BilingualField label="Titre" name="title" required defaults={{ fr: post?.titleFr, ar: post?.titleAr }} />
            <BilingualField label="Résumé" name="excerpt" textarea rows={2} defaults={{ fr: post?.excerptFr, ar: post?.excerptAr }} />
            <RichTextField label="Contenu (FR)" name="contentFr" rows={14} defaultValue={post?.contentFr} hint={FORMAT_HINT} />
            <RichTextField label="Contenu (AR)" name="contentAr" rows={14} dir="rtl" defaultValue={post?.contentAr} hint={FORMAT_HINT} />
          </FormSection>
          <BlockEditor
            initial={parseBlocks(post?.blocks)}
            collections={collections}
            upload={uploadPageImage}
            types={ARTICLE_BLOCKS}
            heading="Éléments à ajouter dans l'article"
            intro="Ils s'affichent sous le texte principal, dans l'ordre de la liste : appel à l'action, FAQ, tableau, bloc HTML, image… Ajoutez un bloc « Texte » entre deux éléments pour continuer l'article."
            empty="Aucun élément pour l'instant. L'article affiche seulement le texte principal."
          />
          <FormSection title="SEO">
            <TextField label="Slug (URL)" name="slug" defaultValue={post?.slug} hint="Généré automatiquement à partir du titre si vide." />
            <TextField label="Titre SEO" name="metaTitle" defaultValue={post?.metaTitle ?? ""} maxLength={70} />
            <TextArea label="Meta description" name="metaDescription" rows={2} defaultValue={post?.metaDescription ?? ""} maxLength={170} />
          </FormSection>
        </div>
        <div className="space-y-6">
          <FormSection title="Publication">
            <SelectField label="Statut" name="status" defaultValue={post?.status ?? "DRAFT"} options={options(POST_STATUS)} />
            <TextField
              label="Date de publication"
              name="publishedAt"
              type="datetime-local"
              defaultValue={toDateInput(post?.publishedAt)}
              hint="Vide = maintenant. Une date future programme l'article."
            />
            <SubmitButton className="btn-primary w-full">{post ? "Enregistrer" : "Créer l'article"}</SubmitButton>
          </FormSection>
          <FormSection title="Organisation">
            <SelectField
              label="Catégorie"
              name="categoryId"
              defaultValue={post?.categoryId ?? ""}
              placeholder="— Aucune —"
              options={categories.map((c) => ({ value: c.id, label: c.nameFr }))}
            />
            <ImageField label="Image de couverture" name="coverImage" current={post?.coverImage} />
            <Field label="Produits recommandés" hint="Ctrl / Cmd + clic pour en sélectionner plusieurs.">
              <select name="productIds" multiple defaultValue={linked} className="input h-48">
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nameFr}
                  </option>
                ))}
              </select>
            </Field>
          </FormSection>
        </div>
      </div>
    </ActionForm>
  );
}
