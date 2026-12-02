import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/action-form";
import { UserForm } from "../user-form";
import { deleteUser } from "../actions";

export const metadata: Metadata = { title: "Modifier l'utilisateur" };

export default async function EditUserPage({ params }: PageProps<"/admin/users/[id]">) {
  const me = await requireAdmin("users");
  const { id } = await params;
  const user = await db.adminUser.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, role: true, active: true, updatedAt: true },
  });
  if (!user) notFound();
  return (
    <>
      <PageHeader
        back={{ href: "/admin/users", label: "Utilisateurs" }}
        title={user.name}
        actions={
          user.id !== me.id && (
            <ConfirmButton action={deleteUser} hidden={{ id }} confirm="Supprimer cet utilisateur ?">
              Supprimer
            </ConfirmButton>
          )
        }
      />
      <UserForm key={user.updatedAt.toISOString()} user={user} />
    </>
  );
}
