import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE } from "@/lib/labels";
import { formatDate } from "@/lib/utils";
import { Badge, PageHeader, Table, Td } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Utilisateurs" };

export default async function UsersPage() {
  await requireAdmin("users");
  const users = await db.adminUser.findMany({ orderBy: { createdAt: "asc" } });
  return (
    <>
      <PageHeader title="Utilisateurs" description="Personnes ayant accès au back-office." actions={<Link href="/admin/users/new" className="btn-primary">+ Nouvel utilisateur</Link>} />
      <Table head={["Nom", "Identifiant", "Rôle", "Statut", "Créé le"]}>
        {users.map((u) => (
          <tr key={u.id} className="hover:bg-slate-50">
            <Td><Link href={`/admin/users/${u.id}`} className="font-medium hover:underline">{u.name}</Link></Td>
            <Td>{u.email}</Td>
            <Td>{ROLE[u.role]}</Td>
            <Td>{u.active ? <Badge tone="green">Actif</Badge> : <Badge>Désactivé</Badge>}</Td>
            <Td className="text-slate-500">{formatDate(u.createdAt)}</Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
