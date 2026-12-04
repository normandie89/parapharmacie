import { ESPACE_INFO } from "@/lib/espaces";
import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, EmptyState, PageHeader, Table, Td, Thumb } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Collections" };

export default async function CollectionsPage() {
  await requireAdmin("catalog");
  const collections = await db.collection.findMany({
    orderBy: [{ sortOrder: "asc" }, { nameFr: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  // Parents followed by their children
  const ordered = collections
    .filter((c) => !c.parentId)
    .flatMap((root) => [root, ...collections.filter((c) => c.parentId === root.id)]);
  const rest = collections.filter((c) => !ordered.includes(c));

  return (
    <>
      <PageHeader
        title="Collections"
        description="Chaque collection a sa propre page : votresite.ma/nom-de-la-collection"
        actions={<Link href="/admin/collections/new" className="btn-primary">+ Nouvelle collection</Link>}
      />
      {collections.length === 0 ? (
        <EmptyState title="Aucune collection." action={<Link href="/admin/collections/new" className="btn-primary">Créer une collection</Link>} />
      ) : (
        <Table head={["", "Nom", "URL", "Produits", "Ordre", "Statut"]}>
          {[...ordered, ...rest].map((c) => (
            <tr key={c.id} className="hover:bg-slate-50">
              <Td className="w-14"><Thumb src={c.image} /></Td>
              <Td>
                <Link href={`/admin/collections/${c.id}`} className={`font-medium hover:underline ${c.parentId ? "ms-6" : ""}`}>
                  {c.parentId && "↳ "}
                  {c.nameFr}
                </Link>
                <span className="ml-2 text-xs text-slate-500" dir="rtl">{c.nameAr}</span>
              </Td>
              <Td className="text-slate-500">/{c.slug}</Td>
              <Td>{c._count.products}</Td>
              <Td>{c.sortOrder}</Td>
              <Td>
                <div className="flex flex-wrap gap-1">
                  {c.active ? <Badge tone="green">Visible</Badge> : <Badge>Masquée</Badge>}
                  {!c.parentId && <Badge tone="outline">{ESPACE_INFO[c.espace].fr}</Badge>}
                  {c.showOnHome && <Badge tone="blue">Accueil</Badge>}
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
