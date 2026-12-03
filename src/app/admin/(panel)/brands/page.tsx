import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, EmptyState, PageHeader, Table, Td, Thumb } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Marques" };

export default async function BrandsPage() {
  await requireAdmin("catalog");
  const brands = await db.brand.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });
  return (
    <>
      <PageHeader title="Marques" actions={<Link href="/admin/brands/new" className="btn-primary">+ Nouvelle marque</Link>} />
      {brands.length === 0 ? (
        <EmptyState title="Aucune marque." action={<Link href="/admin/brands/new" className="btn-primary">Ajouter une marque</Link>} />
      ) : (
        <Table head={["", "Nom", "Produits", "Statut"]}>
          {brands.map((b) => (
            <tr key={b.id} className="hover:bg-slate-50">
              <Td className="w-14"><Thumb src={b.logo} /></Td>
              <Td>
                <Link href={`/admin/brands/${b.id}`} className="font-medium hover:underline">{b.name}</Link>
                {b.featured && <span className="ms-2 rounded border border-black px-1 text-[10px] font-semibold uppercase" title="Mise en avant">Mise en avant</span>}
              </Td>
              <Td>{b._count.products}</Td>
              <Td>{b.active ? <Badge tone="green">Visible</Badge> : <Badge>Masquée</Badge>}</Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
