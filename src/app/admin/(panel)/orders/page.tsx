import Link from "next/link";
import type { Metadata } from "next";
import type { OrderStatus } from "@prisma/client";
import { orderWhere } from "@/lib/order-filters";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ORDER_STATUS, options } from "@/lib/labels";
import { formatDate, formatPrice } from "@/lib/utils";
import { Badge, EmptyState, FilterBar, PageHeader, Pagination, Table, Td } from "@/components/admin/ui";
import { SelectField, TextField } from "@/components/admin/fields";

export const metadata: Metadata = { title: "Commandes" };
const PER_PAGE = 20;

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdmin("orders");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const status = typeof sp.status === "string" && sp.status in ORDER_STATUS ? (sp.status as OrderStatus) : undefined;
  const page = Math.min(500, Math.max(1, Math.floor(Number(sp.page)) || 1));
  const from = typeof sp.from === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.from) ? sp.from : "";
  const to = typeof sp.to === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.to) ? sp.to : "";

  const filters = new URLSearchParams({ ...(q && { q }), ...(status && { status }), ...(from && { from }), ...(to && { to }) });
  const where = orderWhere(filters);

  const [orders, total] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      include: { _count: { select: { items: true } }, items: { where: { priceToConfirm: true }, select: { id: true }, take: 1 } },
    }),
    db.order.count({ where }),
  ]);

  // Numbers with cancelled / returned orders, and blocked numbers
  const phones = [...new Set(orders.map((o) => o.phone))];
  const [failedByPhone, blocked] = await Promise.all([
    db.order.groupBy({ by: ["phone"], where: { phone: { in: phones }, status: { in: ["CANCELLED", "RETURNED"] } }, _count: true }),
    db.blockedPhone.findMany({ where: { phone: { in: phones } }, select: { phone: true } }),
  ]);
  const failed = new Map(failedByPhone.map((g) => [g.phone, g._count]));
  const blockedSet = new Set(blocked.map((b) => b.phone));

  const href = (p: number) => {
    const params = new URLSearchParams(filters);
    params.set("page", String(p));
    return `/admin/orders?${params}`;
  };

  return (
    <>
      <PageHeader
        title="Commandes"
        description={`${total} commande(s) — paiement à la livraison`}
        actions={
          <>
            <a className="btn-secondary" href={`/admin/orders/export?${filters}`}>Exporter (Excel)</a>
            <a className="btn-secondary" href={`/admin/print/slips?${filters}`} target="_blank" rel="noreferrer">Imprimer les bordereaux</a>
            <Link className="btn-secondary" href="/admin/orders/blocked">Numéros bloqués</Link>
          </>
        }
      />
      <FilterBar>
        <TextField label="Recherche" name="q" defaultValue={q} placeholder="Nom, téléphone, n°…" />
        <SelectField label="Statut" name="status" defaultValue={status ?? ""} placeholder="Tous" options={options(ORDER_STATUS)} />
        <TextField label="Du" name="from" type="date" defaultValue={from} />
        <TextField label="Au" name="to" type="date" defaultValue={to} />
      </FilterBar>

      {orders.length === 0 ? (
        <EmptyState title="Aucune commande trouvée." />
      ) : (
        <Table head={["N°", "Client", "Téléphone", "Articles", "Total", "Statut", "Date"]}>
          {orders.map((o) => (
            <tr key={o.id} className="hover:bg-slate-50">
              <Td>
                <Link href={`/admin/orders/${o.id}`} className="font-medium text-brand-700 hover:underline">
                  #{o.number}
                </Link>
              </Td>
              <Td>{o.customerName}</Td>
              <Td>
                <a href={`tel:${o.phone}`} className="hover:underline">
                  {o.phone}
                </a>
                {blockedSet.has(o.phone) ? (
                  <span className="ms-2"><Badge tone="dark">Bloqué</Badge></span>
                ) : failed.get(o.phone) ? (
                  <span className="ms-2" title="Commandes annulées ou retournées avec ce numéro">
                    <Badge tone="outline">{failed.get(o.phone)} refus</Badge>
                  </span>
                ) : null}
              </Td>
              <Td>{o._count.items}</Td>
              <Td className="font-medium">
                {formatPrice(o.total)}
                {o.items.length > 0 && <span className="ms-2"><Badge tone="outline">Prix à confirmer</Badge></span>}
              </Td>
              <Td>
                <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge>
              </Td>
              <Td className="whitespace-nowrap text-slate-500">{formatDate(o.createdAt, true)}</Td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination page={page} pageCount={Math.ceil(total / PER_PAGE)} buildHref={href} />
    </>
  );
}
