import Link from "next/link";
import type { Metadata } from "next";
import type { Prisma, SubmissionStatus, SubmissionType } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { SUBMISSION_STATUS, SUBMISSION_TYPE, options } from "@/lib/labels";
import { formatDate } from "@/lib/utils";
import { Badge, EmptyState, FilterBar, PageHeader, Pagination, Table, Td } from "@/components/admin/ui";
import { SelectField } from "@/components/admin/fields";

export const metadata: Metadata = { title: "Formulaires" };
const PER_PAGE = 25;

export default async function SubmissionsPage({ searchParams }: PageProps<"/admin/submissions">) {
  await requireAdmin("submissions");
  const sp = await searchParams;
  const status = typeof sp.status === "string" && sp.status in SUBMISSION_STATUS ? (sp.status as SubmissionStatus) : undefined;
  const type = typeof sp.type === "string" && sp.type in SUBMISSION_TYPE ? (sp.type as SubmissionType) : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.FormSubmissionWhereInput = { ...(status && { status }), ...(type && { type }) };

  const [items, total] = await Promise.all([
    db.formSubmission.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER_PAGE, take: PER_PAGE }),
    db.formSubmission.count({ where }),
  ]);
  const href = (p: number) =>
    `/admin/submissions?${new URLSearchParams({ ...(status && { status }), ...(type && { type }), page: String(p) })}`;

  return (
    <>
      <PageHeader title="Formulaires" description="Messages envoyés depuis la page contact du site." />
      <FilterBar>
        <SelectField label="Statut" name="status" defaultValue={status ?? ""} placeholder="Tous" options={options(SUBMISSION_STATUS)} />
        <SelectField label="Type" name="type" defaultValue={type ?? ""} placeholder="Tous" options={options(SUBMISSION_TYPE)} />
      </FilterBar>
      {items.length === 0 ? (
        <EmptyState title="Aucun message." />
      ) : (
        <Table head={["Nom", "Téléphone", "Type", "Message", "Statut", "Date"]}>
          {items.map((s) => (
            <tr key={s.id} className={`hover:bg-slate-50 ${s.status === "NEW" ? "font-medium" : ""}`}>
              <Td>
                <Link href={`/admin/submissions/${s.id}`} className="text-brand-700 hover:underline">{s.name}</Link>
              </Td>
              <Td>{s.phone}</Td>
              <Td>{SUBMISSION_TYPE[s.type]}</Td>
              <Td className="max-w-xs truncate text-slate-600">{s.message}</Td>
              <Td><Badge tone={SUBMISSION_STATUS[s.status].tone}>{SUBMISSION_STATUS[s.status].label}</Badge></Td>
              <Td className="whitespace-nowrap text-slate-500">{formatDate(s.createdAt, true)}</Td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination page={page} pageCount={Math.ceil(total / PER_PAGE)} buildHref={href} />
    </>
  );
}
