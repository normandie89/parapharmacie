import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { POST_STATUS } from "@/lib/labels";
import { formatDate } from "@/lib/utils";
import { Badge, EmptyState, PageHeader, Table, Td, Thumb } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Articles" };

export default async function BlogPage() {
  await requireAdmin("blog");
  const posts = await db.blogPost.findMany({
    orderBy: { updatedAt: "desc" },
    include: { category: { select: { nameFr: true } }, author: { select: { name: true } } },
  });
  const now = new Date();
  return (
    <>
      <PageHeader title="Articles de blog" actions={<Link href="/admin/blog/new" className="btn-primary">+ Nouvel article</Link>} />
      {posts.length === 0 ? (
        <EmptyState title="Aucun article." action={<Link href="/admin/blog/new" className="btn-primary">Écrire un article</Link>} />
      ) : (
        <Table head={["", "Titre", "Catégorie", "Auteur", "Statut", "Publication"]}>
          {posts.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50">
              <Td className="w-14"><Thumb src={p.coverImage} /></Td>
              <Td>
                <Link href={`/admin/blog/${p.id}`} className="font-medium hover:underline">{p.titleFr}</Link>
              </Td>
              <Td className="text-slate-600">{p.category?.nameFr ?? "—"}</Td>
              <Td className="text-slate-600">{p.author?.name ?? "—"}</Td>
              <Td>
                {p.status === "PUBLISHED" && p.publishedAt && p.publishedAt > now ? (
                  <Badge tone="purple">Programmé</Badge>
                ) : (
                  <Badge tone={POST_STATUS[p.status].tone}>{POST_STATUS[p.status].label}</Badge>
                )}
              </Td>
              <Td className="text-slate-500">{p.publishedAt ? formatDate(p.publishedAt) : "—"}</Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
