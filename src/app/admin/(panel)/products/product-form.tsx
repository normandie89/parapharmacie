import type { Brand, Collection, Product, ProductImage } from "@prisma/client";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { BilingualField, Checkbox, FormSection, SelectField, TextArea, TextField } from "@/components/admin/fields";
import { PRODUCT_STATUS, options } from "@/lib/labels";
import { toNumber } from "@/lib/utils";
import { saveProduct } from "./actions";

type FullProduct = Product & { images: ProductImage[]; collections: { id: string }[] };

export function ProductForm({
  product,
  brands,
  collections,
}: {
  product?: FullProduct;
  brands: Pick<Brand, "id" | "name">[];
  collections: Pick<Collection, "id" | "nameFr" | "parentId">[];
}) {
  const selected = new Set(product?.collections.map((c) => c.id));
  const roots = collections.filter((c) => !c.parentId);
  const childrenOf = (id: string) => collections.filter((c) => c.parentId === id);

  return (
    <ActionForm action={saveProduct}>
      {product && <input type="hidden" name="id" value={product.id} />}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <FormSection title="Informations">
            <BilingualField label="Nom" name="name" required defaults={{ fr: product?.nameFr, ar: product?.nameAr }} />
            <BilingualField
              label="Description courte"
              name="shortDesc"
              textarea
              rows={2}
              defaults={{ fr: product?.shortDescFr, ar: product?.shortDescAr }}
            />
            <BilingualField
              label="Description"
              name="description"
              rich
              rows={8}
              defaults={{ fr: product?.descriptionFr, ar: product?.descriptionAr }}
            />
            <BilingualField
              label="Conseils d'utilisation"
              name="howToUse"
              rich
              rows={4}
              defaults={{ fr: product?.howToUseFr, ar: product?.howToUseAr }}
            />
            <TextArea label="Composition / ingrédients" name="ingredients" rows={3} defaultValue={product?.ingredients ?? ""} />
          </FormSection>

          <FormSection title="Images" description="La première image est l'image principale.">
            {product && product.images.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {product.images.map((img, i) => (
                  <div key={img.id} className="rounded-lg border p-2 text-xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt="" className="mb-2 aspect-square w-full rounded object-cover" />
                    <label className="flex items-center gap-1.5">
                      <input type="radio" name="mainImage" value={img.id} defaultChecked={i === 0} className="accent-brand-600" />
                      Principale
                    </label>
                    <label className="mt-1 flex items-center gap-1.5 text-red-600">
                      <input type="checkbox" name="removeImage" value={img.id} className="accent-red-600" />
                      Supprimer
                    </label>
                  </div>
                ))}
              </div>
            )}
            <TextField label="Ajouter des images" name="images" type="file" accept="image/*" multiple hint="JPG, PNG, WEBP — 5 Mo max par image." />
          </FormSection>

          <FormSection title="SEO" description="Laisser vide pour utiliser le nom et la description courte.">
            <TextField label="Slug (URL)" name="slug" defaultValue={product?.slug} hint="Le produit sera accessible à l'adresse : votresite.ma/slug — généré à partir du nom si vide." />
            <TextField label="Titre SEO" name="metaTitle" defaultValue={product?.metaTitle ?? ""} maxLength={70} />
            <TextArea label="Meta description" name="metaDescription" rows={2} defaultValue={product?.metaDescription ?? ""} maxLength={170} />
          </FormSection>
        </div>

        <div className="space-y-6">
          <FormSection title="Publication">
            <SelectField label="Statut" name="status" defaultValue={product?.status ?? "DRAFT"} options={options(PRODUCT_STATUS)} />
            <div className="flex flex-col gap-2">
              <Checkbox name="featured" label="Produit à la une (page d'accueil)" defaultChecked={product?.featured} />
              <Checkbox name="isNew" label="Badge « Nouveau »" defaultChecked={product?.isNew} />
            </div>
            <SubmitButton className="btn-primary w-full">{product ? "Enregistrer" : "Créer le produit"}</SubmitButton>
          </FormSection>

          <FormSection title="Prix & stock">
            <Checkbox
              name="priceOnRequest"
              label="Prix à confirmer (pas de prix affiché : le client commande, vous donnez le prix à l'appel)"
              defaultChecked={product?.priceOnRequest}
            />
            <TextField
              label="Prix (MAD)"
              name="price"
              inputMode="decimal"
              defaultValue={product && !(product.priceOnRequest && toNumber(product.price) === 0) ? toNumber(product.price) : ""}
              hint="Obligatoire, sauf si « Prix à confirmer » est coché."
            />
            <TextField
              label="Prix promo (MAD)"
              name="salePrice"
              inputMode="decimal"
              defaultValue={product?.salePrice ? toNumber(product.salePrice) : ""}
              hint="Optionnel. Affiché barré à côté du prix normal."
            />
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Stock" name="stock" type="number" min={0} defaultValue={product?.stock ?? 0} />
              <TextField label="Alerte stock" name="lowStockThreshold" type="number" min={0} defaultValue={product?.lowStockThreshold ?? 5} />
            </div>
            <TextField label="SKU / code-barres" name="sku" defaultValue={product?.sku ?? ""} />
            <TextField label="Contenance" name="volume" placeholder="ex : 50 ml" defaultValue={product?.volume ?? ""} />
          </FormSection>

          <FormSection title="Organisation">
            <SelectField
              label="Marque"
              name="brandId"
              defaultValue={product?.brandId ?? ""}
              placeholder="— Aucune —"
              options={brands.map((b) => ({ value: b.id, label: b.name }))}
            />
            <div>
              <p className="mb-1 text-sm font-medium text-slate-700">Collections</p>
              <div className="max-h-64 space-y-1 overflow-y-auto rounded-lg border p-3">
                {roots.map((c) => (
                  <div key={c.id}>
                    <Checkbox name="collectionIds" label={c.nameFr} defaultChecked={selected.has(c.id)} value={c.id} />
                    <div className="ms-6 space-y-1">
                      {childrenOf(c.id).map((child) => (
                        <div key={child.id}>
                          <Checkbox name="collectionIds" label={child.nameFr} defaultChecked={selected.has(child.id)} value={child.id} />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                {collections.length === 0 && <p className="text-sm text-slate-500">Aucune collection.</p>}
              </div>
            </div>
          </FormSection>
        </div>
      </div>
    </ActionForm>
  );
}
