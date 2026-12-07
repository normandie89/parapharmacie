import Link from "next/link";
import type { Metadata } from "next";
import type { Prisma, ProductStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PRODUCT_STATUS, options } from "@/lib/labels";
import { formatPrice } from "@/lib/utils";
import { Badge, EmptyState, FilterBar, PageHeader, Pagination, Table, Td, Thumb } from "@/components/admin/ui";
import { SelectField, TextField } from "@/components/admin/fields";

export const metadata: Metadata = { title: "Produits" };
const PER_PAGE = 25;

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin("catalog");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const status = typeof sp.status === "string" && sp.status in PRODUCT_STATUS ? (sp.status as ProductStatus) : undefined;
  const brandId = typeof sp.brand === "string" && sp.brand ? sp.brand : undefined;
  const collectionId = typeof sp.collection === "string" && sp.collection ? sp.collection : undefined;
  const page = Math.max(1, Number(sp.page) || 1);

  const where: Prisma.ProductWhereInput = {
    ...(status && { status }),
    ...(brandId && { brandId }),
    ...(collectionId && { collections: { some: { id: collectionId } } }),
    ...(q && {
      OR: [
        { nameFr: { contains: q, mode: "insensitive" } },
        { nameAr: { contains: q } },
        { sku: { contains: q, mode: "insensitive" } },
      ],
    }),
  };

  const [products, total, brands, collections] = await Promise.all([
    db.product.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      include: { brand: { select: { name: true } }, images: { take: 1, orderBy: { sortOrder: "asc" } } },
    }),
    db.product.count({ where }),
    db.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.collection.findMany({ orderBy: { nameFr: "asc" }, select: { id: true, nameFr: true } }),
  ]);

  const href = (p: number) =>
    `/admin/products?${new URLSearchParams({
      ...(q && { q }),
      ...(status && { status }),
      ...(brandId && { brand: brandId }),
      ...(collectionId && { collection: collectionId }),
      page: String(p),
    })}`;

  return (
    <>
      <PageHeader
        title="Produits"
        description={`${total} produit(s)`}
        actions={
          <>
            <Link href="/admin/products/bulk" className="btn-secondary">
              Modification en masse
            </Link>
            <Link href="/admin/products/new" className="btn-primary">
              + Nouveau produit
            </Link>
          </>
        }
      />
      <FilterBar>
        <TextField label="Recherche" name="q" defaultValue={q} placeholder="Nom, SKU…" />
        <SelectField label="Statut" name="status" defaultValue={status ?? ""} placeholder="Tous" options={options(PRODUCT_STATUS)} />
        <SelectField label="Marque" name="brand" defaultValue={brandId ?? ""} placeholder="Toutes" options={brands.map((b) => ({ value: b.id, label: b.name }))} />
        <SelectField label="Collection" name="collection" defaultValue={collectionId ?? ""} placeholder="Toutes" options={collections.map((c) => ({ value: c.id, label: c.nameFr }))} />
      </FilterBar>

      {products.length === 0 ? (
        <EmptyState
          title="Aucun produit."
          action={
            <Link href="/admin/products/new" className="btn-primary">
              Ajouter un produit
            </Link>
          }
        />
      ) : (
        <Table head={["", "Produit", "Marque", "Prix", "Stock", "Statut"]}>
          {products.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50">
              <Td className="w-14">
                <Thumb src={p.images[0]?.url} />
              </Td>
              <Td>
                <Link href={`/admin/products/${p.id}`} className="font-medium text-slate-900 hover:text-brand-700 hover:underline">
                  {p.nameFr}
                </Link>
                <div className="text-xs text-slate-500" dir="rtl">{p.nameAr}</div>
              </Td>
              <Td className="text-slate-600">{p.brand?.name ?? "—"}</Td>
              <Td className="whitespace-nowrap">
                {p.priceOnRequest ? (
                  <Badge tone="outline">Sur demande</Badge>
                ) : p.salePrice ? (
                  <>
                    <span className="font-medium text-red-600">{formatPrice(p.salePrice)}</span>{" "}
                    <span className="text-xs text-slate-400 line-through">{formatPrice(p.price)}</span>
                  </>
                ) : (
                  formatPrice(p.price)
                )}
              </Td>
              <Td>
                <Badge tone={p.stock === 0 ? "red" : p.stock <= p.lowStockThreshold ? "amber" : "gray"}>{p.stock}</Badge>
              </Td>
              <Td>
                <Badge tone={PRODUCT_STATUS[p.status].tone}>{PRODUCT_STATUS[p.status].label}</Badge>
                {p.featured && <span className="ms-2 rounded border border-black px-1 text-[10px] font-semibold uppercase" title="À la une">À la une</span>}
              </Td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination page={page} pageCount={Math.ceil(total / PER_PAGE)} buildHref={href} />
    </>
  );
}
