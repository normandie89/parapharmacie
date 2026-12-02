import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/admin/ui";
import { UserForm } from "../user-form";

export const metadata: Metadata = { title: "Nouvel utilisateur" };

export default async function NewUserPage() {
  await requireAdmin("users");
  return (
    <>
      <PageHeader back={{ href: "/admin/users", label: "Utilisateurs" }} title="Nouvel utilisateur" />
      <UserForm />
    </>
  );
}
