import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PRODUCT_STATUS, options } from "@/lib/labels";
import { filterParams, productWhere, readProductFilters } from "@/lib/product-filters";
import { toNumber } from "@/lib/utils";
import { EmptyState, FilterBar, PageHeader, Pagination, Thumb } from "@/components/admin/ui";
import { SelectField, TextField } from "@/components/admin/fields";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { applyToSelection, importProductsCsv, saveBulkTable } from "./actions";

export const metadata: Metadata = { title: "Modification en masse" };
const PER_PAGE = 50;

const money = (v: unknown) => (v === null || v === undefined ? "" : String(toNumber(v as number)));

export default async function BulkProductsPage({ searchParams }: PageProps<"/admin/products/bulk">) {
  await requireAdmin("catalog");
  const sp = await searchParams;
  const filters = readProductFilters((k) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined));
  const page = Math.min(500, Math.max(1, Math.floor(Number(sp.page)) || 1));
  const where = productWhere(filters);
  const params = filterParams(filters);

  const [products, total, brands, collections] = await Promise.all([
    db.product.findMany({
      where,
      orderBy: { nameFr: "asc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      select: {
        id: true, nameFr: true, sku: true, price: true, salePrice: true, priceOnRequest: true, stock: true, status: true,
        images: { take: 1, orderBy: { sortOrder: "asc" }, select: { url: true } },
      },
    }),
    db.product.count({ where }),
    db.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.collection.findMany({ orderBy: { nameFr: "asc" }, select: { id: true, nameFr: true } }),
  ]);
  const pageHref = (p: number) => {
    const q = new URLSearchParams(params);
    q.set("page", String(p));
    return `/admin/products/bulk?${q}`;
  };
  const hidden = Object.entries({ q: filters.q, status: filters.status, brand: filters.brand, collection: filters.collection });

  return (
    <>
      <PageHeader
        back={{ href: "/admin/products", label: "Produits" }}
        title="Modification en masse"
        description="Prix, promotions, stock et statut de plusieurs produits à la fois : dans le tableau, avec une action groupée, ou via Excel."
      />

      <FilterBar>
        <TextField label="Recherche" name="q" defaultValue={filters.q} placeholder="Nom, référence…" />
        <SelectField label="Statut" name="status" defaultValue={filters.status ?? ""} placeholder="Tous" options={options(PRODUCT_STATUS)} />
        <SelectField label="Marque" name="brand" defaultValue={filters.brand ?? ""} placeholder="Toutes" options={brands.map((b) => ({ value: b.id, label: b.name }))} />
        <SelectField label="Collection" name="collection" defaultValue={filters.collection ?? ""} placeholder="Toutes" options={collections.map((c) => ({ value: c.id, label: c.nameFr }))} />
      </FilterBar>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-semibold">Action groupée</h2>
          <p className="mt-1 text-sm text-slate-500">S&apos;applique aux <strong>{total}</strong> produit(s) correspondant aux filtres ci-dessus.</p>
          <ActionForm action={applyToSelection} className="mt-4 flex flex-wrap items-end gap-3">
            {hidden.map(([k, v]) => v && <input key={k} type="hidden" name={`f.${k}`} value={v} />)}
            <SelectField
              label="Action"
              name="op"
              placeholder="Choisir…"
              options={[
                { value: "promoPct", label: "Mettre en promotion (remise en %)" },
                { value: "promoClear", label: "Retirer les promotions" },
                { value: "pricePct", label: "Changer les prix (+ ou - en %)" },
                { value: "stockSet", label: "Fixer le stock à" },
                { value: "PUBLISHED", label: "Publier" },
                { value: "DRAFT", label: "Passer en brouillon" },
                { value: "ARCHIVED", label: "Archiver" },
              ]}
            />
            <TextField label="Valeur" name="value" placeholder="ex : 10" className="w-28" />
            <SubmitButton className="btn-primary" pendingText="…">Appliquer</SubmitButton>
          </ActionForm>
        </section>

        <section className="card p-5">
          <h2 className="font-semibold">Via Excel</h2>
          <ol className="mt-1 list-decimal space-y-0.5 ps-5 text-sm text-slate-500">
            <li>Exportez les produits (avec les filtres ci-dessus).</li>
            <li>Dans Excel, modifiez les colonnes Prix, Prix promo, Prix sur demande, Stock ou Statut. Ne changez pas la colonne « id ».</li>
            <li>Enregistrez au format CSV, puis importez le fichier.</li>
          </ol>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <a className="btn-secondary" href={`/admin/products/export?${params}`}>Exporter ({total})</a>
            <ActionForm action={importProductsCsv} className="flex flex-wrap items-end gap-2">
              <input type="file" name="file" accept=".csv,text/csv" className="max-w-56 text-sm" required />
              <SubmitButton className="btn-primary" pendingText="Import…">Importer</SubmitButton>
            </ActionForm>
          </div>
        </section>
      </div>

      {products.length === 0 ? (
        <EmptyState title="Aucun produit." />
      ) : (
        <ActionForm action={saveBulkTable}>
          <input type="hidden" name="ids" value={products.map((p) => p.id).join(",")} />
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-3 font-medium">Produit</th>
                  <th className="px-3 py-3 font-medium">Prix (DH)</th>
                  <th className="px-3 py-3 font-medium">Promo (DH)</th>
                  <th className="px-3 py-3 font-medium">Sur demande</th>
                  <th className="px-3 py-3 font-medium">Stock</th>
                  <th className="px-3 py-3 font-medium">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2">
                      <div className="flex min-w-64 items-center gap-3">
                        <Thumb src={p.images[0]?.url} />
                        <div className="min-w-0">
                          <Link href={`/admin/products/${p.id}`} className="line-clamp-2 font-medium hover:underline">{p.nameFr}</Link>
                          {p.sku && <p className="text-xs text-slate-500">{p.sku}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2"><input className="input w-28" name={`p.${p.id}.price`} defaultValue={money(p.price)} inputMode="decimal" aria-label={`Prix de ${p.nameFr}`} /></td>
                    <td className="px-3 py-2"><input className="input w-28" name={`p.${p.id}.salePrice`} defaultValue={money(p.salePrice)} inputMode="decimal" placeholder="—" aria-label={`Prix promo de ${p.nameFr}`} /></td>
                    <td className="px-3 py-2 text-center"><input type="checkbox" className="size-4 accent-black" name={`p.${p.id}.priceOnRequest`} defaultChecked={p.priceOnRequest} aria-label={`Prix sur demande pour ${p.nameFr}`} /></td>
                    <td className="px-3 py-2"><input className="input w-20" name={`p.${p.id}.stock`} defaultValue={p.stock} inputMode="numeric" aria-label={`Stock de ${p.nameFr}`} /></td>
                    <td className="px-3 py-2">
                      <select className="input w-32" name={`p.${p.id}.status`} defaultValue={p.status} aria-label={`Statut de ${p.nameFr}`}>
                        {options(PRODUCT_STATUS).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="sticky bottom-0 z-10 mt-3 flex items-center gap-3 border-t bg-neutral-50/95 py-3 backdrop-blur">
            <SubmitButton>Enregistrer les modifications</SubmitButton>
            <span className="text-sm text-slate-500">Seuls les produits modifiés sont mis à jour.</span>
          </div>
        </ActionForm>
      )}
      <Pagination page={page} pageCount={Math.ceil(total / PER_PAGE)} buildHref={pageHref} />
    </>
  );
}
