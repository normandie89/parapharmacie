import Link from "next/link";
import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { Badge, EmptyState, FilterBar, PageHeader, Pagination, Table, Td } from "@/components/admin/ui";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { FormSection, SelectField, TextArea, TextField } from "@/components/admin/fields";
import { importRedirects, saveRedirect } from "./actions";

export const metadata: Metadata = { title: "Redirections" };
const PER_PAGE = 50;

export default async function RedirectsPage({ searchParams }: PageProps<"/admin/redirects">) {
  await requireAdmin("seo");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.RedirectWhereInput = q
    ? { OR: [{ fromPath: { contains: q, mode: "insensitive" } }, { toPath: { contains: q, mode: "insensitive" } }] }
    : {};
  const [rows, total] = await Promise.all([
    db.redirect.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER_PAGE, take: PER_PAGE }),
    db.redirect.count({ where }),
  ]);

  return (
    <>
      <PageHeader
        title="Redirections"
        description="Envoyez automatiquement les visiteurs (et Google) d'une ancienne adresse vers une nouvelle."
      />

      <div className="mb-8 grid gap-6 lg:grid-cols-2">
        <ActionForm action={saveRedirect}>
          <FormSection title="Ajouter une redirection">
            <TextField label="Ancienne adresse" name="fromPath" required placeholder="/ancien-produit" hint="Le chemin, ou l'URL complète de l'ancien site. Terminez par /* pour rediriger tout un dossier : /product/* vers /* envoie /product/creme-x vers /creme-x." />
            <TextField label="Nouvelle adresse" name="toPath" required placeholder="/nouveau-produit" hint="Un chemin du site (/creme-hydratante) ou une URL complète (https://…)." />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label="Type"
                name="type"
                defaultValue="301"
                options={[
                  { value: "301", label: "301 — permanente (recommandé)" },
                  { value: "302", label: "302 — temporaire" },
                ]}
              />
              <TextField label="Note (optionnel)" name="note" />
            </div>
            <SubmitButton>Ajouter</SubmitButton>
          </FormSection>
        </ActionForm>

        <ActionForm action={importRedirects}>
          <FormSection title="Import en masse" description="Une redirection par ligne : ancienne,nouvelle (virgule, point-virgule ou tabulation). Idéal pour migrer un ancien site.">
            <TextArea
              label="Lignes"
              name="lines"
              rows={6}
              spellCheck={false}
              dir="ltr"
              placeholder={"/ancienne-page.html,/nouvelle-page\n/produits/creme-x,/creme-x"}
              className="font-mono"
            />
            <div className="flex flex-wrap items-end gap-3">
              <SelectField
                label="Type"
                name="type"
                defaultValue="301"
                options={[
                  { value: "301", label: "301 — permanente" },
                  { value: "302", label: "302 — temporaire" },
                ]}
              />
              <SubmitButton>Importer</SubmitButton>
            </div>
          </FormSection>
        </ActionForm>
      </div>

      <FilterBar>
        <TextField label="Recherche" name="q" defaultValue={q} placeholder="/adresse" />
      </FilterBar>

      {rows.length === 0 ? (
        <EmptyState title="Aucune redirection." />
      ) : (
        <Table head={["Ancienne adresse", "", "Nouvelle adresse", "Type", "Visites", "Dernière visite", ""]}>
          {rows.map((r) => (
            <tr key={r.id} className={r.active ? "hover:bg-neutral-50" : "text-neutral-400 hover:bg-neutral-50"}>
              <Td className="font-mono text-xs">{r.fromPath}</Td>
              <Td className="text-neutral-400">→</Td>
              <Td className="max-w-xs truncate font-mono text-xs">{r.toPath}</Td>
              <Td>
                <Badge tone={r.permanent ? "dark" : "gray"}>{r.permanent ? "301" : "302"}</Badge>
                {!r.active && <span className="ms-1"><Badge tone="outline">Désactivée</Badge></span>}
              </Td>
              <Td>{r.hits}</Td>
              <Td className="whitespace-nowrap text-neutral-500">{r.lastHitAt ? formatDate(r.lastHitAt, true) : "—"}</Td>
              <Td>
                <Link href={`/admin/redirects/${r.id}`} className="text-sm underline">Modifier</Link>
              </Td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination page={page} pageCount={Math.ceil(total / PER_PAGE)} buildHref={(p) => `/admin/redirects?${new URLSearchParams({ ...(q && { q }), page: String(p) })}`} />
    </>
  );
}
