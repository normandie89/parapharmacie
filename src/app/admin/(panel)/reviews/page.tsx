import Link from "next/link";
import type { Metadata } from "next";
import type { Prisma, ReviewStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { REVIEW_STATUS, options } from "@/lib/labels";
import { formatDate } from "@/lib/utils";
import { Badge, EmptyState, FilterBar, PageHeader, Pagination } from "@/components/admin/ui";
import { SelectField } from "@/components/admin/fields";
import { approveAllPending, deleteReview, setReviewStatus } from "./actions";

export const metadata: Metadata = { title: "Avis clients" };
const PER_PAGE = 20;

function Stars({ n }: { n: number }) {
  return (
    <span className="tracking-tight" aria-label={`${n} sur 5`}>
      {"★".repeat(n)}
      <span className="text-neutral-300">{"★".repeat(5 - n)}</span>
    </span>
  );
}

export default async function ReviewsPage({ searchParams }: PageProps<"/admin/reviews">) {
  await requireAdmin("catalog");
  const sp = await searchParams;
  const status =
    typeof sp.status === "string" && sp.status in REVIEW_STATUS ? (sp.status as ReviewStatus) : sp.status === "all" ? undefined : "PENDING";
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.ReviewWhereInput = status ? { status } : {};

  const [items, total, pending] = await Promise.all([
    db.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      include: { product: { select: { nameFr: true, slug: true, id: true } } },
    }),
    db.review.count({ where }),
    db.review.count({ where: { status: "PENDING" } }),
  ]);
  const href = (p: number) => `/admin/reviews?${new URLSearchParams({ status: status ?? "all", page: String(p) })}`;

  return (
    <>
      <PageHeader
        title="Avis clients"
        description="Les avis envoyés depuis les fiches produits. Ils apparaissent sur le site, et dans les données Google, seulement après validation."
      />
      <FilterBar>
        <SelectField
          label="Statut"
          name="status"
          defaultValue={status ?? "all"}
          options={[...options(REVIEW_STATUS), { value: "all", label: "Tous" }]}
        />
      </FilterBar>
      {status === "PENDING" && pending > 1 && (
        <form action={approveAllPending} className="mb-4">
          <button className="rounded-lg border border-black px-3 py-2 text-sm font-medium hover:bg-black hover:text-white">
            Publier les {pending} avis à valider
          </button>
        </form>
      )}
      {items.length === 0 ? (
        <EmptyState title={status === "PENDING" ? "Aucun avis à valider." : "Aucun avis."} />
      ) : (
        <ul className="space-y-3">
          {items.map((r) => (
            <li key={r.id} className="rounded-xl border bg-white p-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <Stars n={r.rating} />
                <b>{r.name}</b>
                {r.city && <span className="text-slate-500">{r.city}</span>}
                {r.verified && <Badge tone="dark">Achat vérifié</Badge>}
                <Badge tone={REVIEW_STATUS[r.status].tone}>{REVIEW_STATUS[r.status].label}</Badge>
                <span className="text-slate-500">{formatDate(r.createdAt, true)} · {r.locale === "ar" ? "arabe" : "français"}</span>
              </div>
              <p className="mt-1 text-sm">
                <Link href={`/admin/products/${r.product.id}`} className="text-brand-700 hover:underline">{r.product.nameFr}</Link>
                {" · "}
                <a href={`/${r.product.slug}#avis`} target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:underline">voir la fiche ↗</a>
              </p>
              <p className="mt-2 whitespace-pre-line" dir="auto">{r.comment}</p>
              {r.phone && <p className="mt-1 text-xs text-slate-500">Téléphone (privé) : <span dir="ltr">{r.phone}</span></p>}
              <div className="mt-3 flex flex-wrap gap-2 text-sm">
                {r.status !== "APPROVED" && (
                  <form action={setReviewStatus}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value="APPROVED" />
                    <button className="rounded-lg bg-black px-3 py-1.5 font-medium text-white">Publier</button>
                  </form>
                )}
                {r.status !== "REJECTED" && (
                  <form action={setReviewStatus}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value="REJECTED" />
                    <button className="rounded-lg border border-black px-3 py-1.5 font-medium">{r.status === "APPROVED" ? "Retirer du site" : "Refuser"}</button>
                  </form>
                )}
                <form action={deleteReview}>
                  <input type="hidden" name="id" value={r.id} />
                  <button className="rounded-lg px-3 py-1.5 text-slate-500 hover:text-black hover:underline">Supprimer</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={page} pageCount={Math.ceil(total / PER_PAGE)} buildHref={href} />
    </>
  );
}
