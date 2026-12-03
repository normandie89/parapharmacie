import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { POST_STATUS } from "@/lib/labels";
import { formatDate } from "@/lib/utils";
import { Badge, EmptyState, PageHeader, Table, Td } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Pages" };

export default async function PagesPage() {
  await requireAdmin("blog");
  const pages = await db.page.findMany({ orderBy: { updatedAt: "desc" } });
  return (
    <>
      <PageHeader
        title="Pages"
        description="Créez des pages personnalisées (À propos, Livraison, CGV, landing pages…) à partir de blocs."
        actions={<Link href="/admin/pages/new" className="btn-primary">+ Nouvelle page</Link>}
      />
      {pages.length === 0 ? (
        <EmptyState title="Aucune page." action={<Link href="/admin/pages/new" className="btn-primary">Créer une page</Link>} />
      ) : (
        <Table head={["Titre", "Adresse", "Blocs", "Statut", "Pied de page", "Modifiée"]}>
          {pages.map((p) => (
            <tr key={p.id} className="hover:bg-neutral-50">
              <Td>
                <Link href={`/admin/pages/${p.id}`} className="font-medium hover:underline">{p.titleFr}</Link>
                <span dir="rtl" className="ml-2 text-neutral-400">{p.titleAr}</span>
              </Td>
              <Td className="font-mono text-xs">/{p.slug}</Td>
              <Td>{Array.isArray(p.blocks) ? p.blocks.length : 0}</Td>
              <Td><Badge tone={POST_STATUS[p.status].tone}>{POST_STATUS[p.status].label}</Badge></Td>
              <Td>{p.showInFooter ? "Oui" : "—"}</Td>
              <Td className="text-neutral-500">{formatDate(p.updatedAt)}</Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
