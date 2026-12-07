import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { EmptyState, FilterBar, PageHeader, Pagination, Table, Td } from "@/components/admin/ui";
import { SelectField, TextField } from "@/components/admin/fields";

export const metadata: Metadata = { title: "Journal d'activité" };
const PER_PAGE = 50;

export default async function ActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  await requireAdmin("settings");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const user = typeof sp.user === "string" ? sp.user : "";
  const page = Math.min(500, Math.max(1, Math.floor(Number(sp.page)) || 1));
  const where = {
    ...(q ? { action: { contains: q, mode: "insensitive" as const } } : {}),
    ...(user ? { userId: user } : {}),
  };
  const [entries, total, users] = await Promise.all([
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER_PAGE, take: PER_PAGE }),
    db.auditLog.count({ where }),
    db.adminUser.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const href = (p: number) => `/admin/activity?${new URLSearchParams({ ...(q && { q }), ...(user && { user }), page: String(p) })}`;

  return (
    <>
      <PageHeader title="Journal d'activité" description="Qui a fait quoi dans le back-office : connexions, commandes, catalogue, contenu, réglages. Conservé un an." />
      <FilterBar>
        <TextField label="Recherche" name="q" defaultValue={q} placeholder="ex : commande #12, produit…" />
        <SelectField label="Utilisateur" name="user" defaultValue={user} placeholder="Tous" options={users.map((u) => ({ value: u.id, label: u.name }))} />
      </FilterBar>
      {entries.length === 0 ? (
        <EmptyState title="Aucune activité enregistrée." />
      ) : (
        <Table head={["Date", "Utilisateur", "Action", "Adresse IP"]}>
          {entries.map((e) => (
            <tr key={e.id}>
              <Td className="whitespace-nowrap text-slate-500">{formatDate(e.createdAt, true)}</Td>
              <Td className="whitespace-nowrap font-medium">{e.userName}</Td>
              <Td>{e.link ? <Link className="hover:underline" href={e.link}>{e.action}</Link> : e.action}</Td>
              <Td className="text-xs text-slate-500">{e.ip}</Td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination page={page} pageCount={Math.ceil(total / PER_PAGE)} buildHref={href} />
    </>
  );
}
