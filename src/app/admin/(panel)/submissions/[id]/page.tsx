import { Icon } from "@/components/admin/icons";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { SUBMISSION_STATUS, SUBMISSION_TYPE, options } from "@/lib/labels";
import { formatDate, whatsappLink } from "@/lib/utils";
import { Badge, PageHeader } from "@/components/admin/ui";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/admin/action-form";
import { SelectField, TextArea } from "@/components/admin/fields";
import { deleteSubmission, updateSubmission } from "../actions";

export const metadata: Metadata = { title: "Message" };

export default async function SubmissionPage({ params }: PageProps<"/admin/submissions/[id]">) {
  await requireAdmin("submissions");
  const { id } = await params;
  let sub = await db.formSubmission.findUnique({ where: { id } });
  if (!sub) notFound();
  // Opening a new message marks it as read
  if (sub.status === "NEW") sub = await db.formSubmission.update({ where: { id }, data: { status: "READ" } });

  return (
    <>
      <PageHeader
        back={{ href: "/admin/submissions", label: "Formulaires" }}
        title={sub.name}
        description={`${SUBMISSION_TYPE[sub.type]} · ${formatDate(sub.createdAt, true)}`}
        actions={<Badge tone={SUBMISSION_STATUS[sub.status].tone}>{SUBMISSION_STATUS[sub.status].label}</Badge>}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <dl className="mb-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Téléphone</dt>
              <dd className="font-medium">{sub.phone}</dd>
            </div>
            {sub.email && (
              <div>
                <dt className="text-slate-500">E-mail</dt>
                <dd className="font-medium">{sub.email}</dd>
              </div>
            )}
          </dl>
          <p className="whitespace-pre-line rounded-lg bg-slate-50 p-4 text-sm" dir="auto">{sub.message}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={`tel:${sub.phone}`} className="btn-secondary"><Icon name="phone" /> Appeler</a>
            <a href={whatsappLink(sub.phone, `Bonjour ${sub.name}, `)} target="_blank" rel="noreferrer" className="btn-secondary"><Icon name="message" /> WhatsApp</a>
            {sub.email && <a href={`mailto:${sub.email}`} className="btn-secondary"><Icon name="mail" /> E-mail</a>}
          </div>
        </section>
        <div className="space-y-6">
          <section className="card p-5">
            <ActionForm action={updateSubmission} className="space-y-3">
              <input type="hidden" name="id" value={sub.id} />
              <SelectField label="Statut" name="status" defaultValue={sub.status} options={options(SUBMISSION_STATUS)} />
              <TextArea label="Notes internes" name="adminNotes" defaultValue={sub.adminNotes ?? ""} />
              <SubmitButton className="btn-primary w-full" />
            </ActionForm>
          </section>
          <ConfirmButton action={deleteSubmission} hidden={{ id: sub.id }} confirm="Supprimer ce message ?" className="btn-danger w-full">
            Supprimer
          </ConfirmButton>
        </div>
      </div>
    </>
  );
}
