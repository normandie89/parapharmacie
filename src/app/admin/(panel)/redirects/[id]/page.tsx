import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/ui";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/admin/action-form";
import { Checkbox, FormSection, SelectField, TextField } from "@/components/admin/fields";
import { deleteRedirect, saveRedirect } from "../actions";

export const metadata: Metadata = { title: "Modifier la redirection" };

export default async function EditRedirectPage({ params }: PageProps<"/admin/redirects/[id]">) {
  await requireAdmin("seo");
  const { id } = await params;
  const r = await db.redirect.findUnique({ where: { id } });
  if (!r) notFound();
  return (
    <>
      <PageHeader
        back={{ href: "/admin/redirects", label: "Redirections" }}
        title={r.fromPath}
        description={`${r.hits} visite(s) redirigée(s)`}
        actions={
          <ConfirmButton action={deleteRedirect} hidden={{ id }} confirm="Supprimer cette redirection ?">
            Supprimer
          </ConfirmButton>
        }
      />
      <ActionForm action={saveRedirect} className="max-w-2xl">
        <input type="hidden" name="id" value={r.id} />
        <FormSection title="Redirection">
          <TextField label="Ancienne adresse" name="fromPath" required defaultValue={r.fromPath} />
          <TextField label="Nouvelle adresse" name="toPath" required defaultValue={r.toPath} />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Type"
              name="type"
              defaultValue={r.permanent ? "301" : "302"}
              options={[
                { value: "301", label: "301 — permanente" },
                { value: "302", label: "302 — temporaire" },
              ]}
            />
            <TextField label="Note" name="note" defaultValue={r.note ?? ""} />
          </div>
          <Checkbox name="active" label="Active" defaultChecked={r.active} />
          <SubmitButton />
        </FormSection>
      </ActionForm>
    </>
  );
}
