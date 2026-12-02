import Link from "next/link";
import type { Metadata } from "next";
import type { OrderStatus, Prisma } from "@prisma/client";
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
  const page = Math.max(1, Number(sp.page) || 1);

  const where: Prisma.OrderWhereInput = {
    ...(status ? { status } : {}),
    ...(q
      ? {
          OR: [
            { customerName: { contains: q, mode: "insensitive" } },
            { phone: { contains: q.replace(/\s/g, "") } },
            ...(/^\d+$/.test(q) ? [{ number: Number(q) }] : []),
          ],
        }
      : {}),
  };

  const [orders, total] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      include: { _count: { select: { items: true } } },
    }),
    db.order.count({ where }),
  ]);

  const href = (p: number) => {
    const params = new URLSearchParams({ ...(q && { q }), ...(status && { status }), page: String(p) });
    return `/admin/orders?${params}`;
  };

  return (
    <>
      <PageHeader title="Commandes" description={`${total} commande(s) — paiement à la livraison`} />
      <FilterBar>
        <TextField label="Recherche" name="q" defaultValue={q} placeholder="Nom, téléphone, n°…" />
        <SelectField label="Statut" name="status" defaultValue={status ?? ""} placeholder="Tous" options={options(ORDER_STATUS)} />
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
              </Td>
              <Td>{o._count.items}</Td>
              <Td className="font-medium">{formatPrice(o.total)}</Td>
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
