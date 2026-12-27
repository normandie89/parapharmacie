import Link from "next/link";
import bcrypt from "bcryptjs";
import type { Metadata } from "next";
import { can, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ORDER_STATUS } from "@/lib/labels";
import { formatDate, formatPrice } from "@/lib/utils";
import { Badge, PageHeader, Table, Td } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Tableau de bord" };

function startOf(unit: "day" | "month") {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  if (unit === "month") d.setDate(1);
  return d;
}

export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  const user = await requireAdmin();
  const { forbidden } = await searchParams;
  // Default or trivial password still in use: warn until it is changed
  const account = await db.adminUser.findUnique({ where: { id: user.id }, select: { passwordHash: true } });
  const weakPassword =
    !!account && (await Promise.all(["admin", user.email].map((p) => bcrypt.compare(p, account.passwordHash)))).some(Boolean);
  const showOrders = can(user.role, "orders");
  const showCatalog = can(user.role, "catalog");

  const [todayOrders, monthRevenue, statusCounts, newSubmissions, lowStock, latestOrders, productCount] =
    await Promise.all([
      showOrders ? db.order.count({ where: { createdAt: { gte: startOf("day") } } }) : 0,
      showOrders
        ? db.order.aggregate({
            _sum: { total: true },
            where: { createdAt: { gte: startOf("month") }, status: { in: ["CONFIRMED", "SHIPPED", "DELIVERED"] } },
          })
        : null,
      showOrders ? db.order.groupBy({ by: ["status"], _count: true }) : [],
      showOrders ? db.formSubmission.count({ where: { status: "NEW" } }) : 0,
      showCatalog
        ? db.product.findMany({
            where: { status: "PUBLISHED", stock: { lte: db.product.fields.lowStockThreshold } },
            select: { id: true, nameFr: true, stock: true },
            orderBy: { stock: "asc" },
            take: 8,
          })
        : [],
      showOrders ? db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8 }) : [],
      showCatalog ? db.product.count({ where: { status: "PUBLISHED" } }) : 0,
    ]);

  const countFor = (s: keyof typeof ORDER_STATUS) =>
    statusCounts.find((c) => c.status === s)?._count ?? 0;

  return (
    <>
      <PageHeader title={`Bonjour ${user.name}`} description="Voici ce qui se passe sur votre boutique." />

      {weakPassword && (
        <div className="mb-6 rounded-lg border-2 border-black bg-white px-4 py-3 text-sm">
          <strong>Mot de passe non sécurisé.</strong> Ce compte utilise un mot de passe trop simple.{" "}
          {can(user.role, "users") ? (
            <>
              Changez-le maintenant dans{" "}
              <Link className="underline" href={`/admin/users/${user.id}`}>
                Utilisateurs
              </Link>{" "}
              (10 caractères minimum).
            </>
          ) : (
            "Demandez à un super administrateur de le changer."
          )}
        </div>
      )}

      {forbidden && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Vous n&apos;avez pas accès à cette section.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {showOrders && (
          <>
            <Stat label="Commandes à confirmer" value={countFor("NEW")} href="/admin/orders?status=NEW" highlight />
            <Stat label="Commandes aujourd'hui" value={todayOrders} href="/admin/orders" />
            <Stat
              label="CA du mois (confirmé)"
              value={formatPrice(monthRevenue?._sum.total ?? 0)}
              href="/admin/orders"
            />
            <Stat label="Messages non lus" value={newSubmissions} href="/admin/submissions?status=NEW" />
          </>
        )}
        {showCatalog && <Stat label="Produits publiés" value={productCount} href="/admin/products" />}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {showOrders && (
          <section className="lg:col-span-2">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Dernières commandes</h2>
              <Link href="/admin/orders" className="text-sm text-brand-700 hover:underline">
                Tout voir
              </Link>
            </div>
            <Table head={["N°", "Client", "Total", "Statut", "Date"]}>
              {latestOrders.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50">
                  <Td>
                    <Link href={`/admin/orders/${o.id}`} className="font-medium text-brand-700 hover:underline">
                      #{o.number}
                    </Link>
                  </Td>
                  <Td>{o.customerName}</Td>
                  <Td>{formatPrice(o.total)}</Td>
                  <Td>
                    <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge>
                  </Td>
                  <Td className="text-slate-500">{formatDate(o.createdAt, true)}</Td>
                </tr>
              ))}
              {latestOrders.length === 0 && (
                <tr>
                  <Td className="text-slate-500">Aucune commande pour le moment.</Td>
                </tr>
              )}
            </Table>
          </section>
        )}

        {showOrders && (
          <section>
            <h2 className="mb-3 font-semibold">Commandes par statut</h2>
            <div className="card divide-y">
              {(Object.keys(ORDER_STATUS) as (keyof typeof ORDER_STATUS)[]).map((s) => (
                <Link
                  key={s}
                  href={`/admin/orders?status=${s}`}
                  className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-slate-50"
                >
                  <Badge tone={ORDER_STATUS[s].tone}>{ORDER_STATUS[s].label}</Badge>
                  <span className="font-medium">{countFor(s)}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {showCatalog && (
          <section>
            <h2 className="mb-3 font-semibold">Stock faible</h2>
            <div className="card divide-y">
              {lowStock.map((p) => (
                <Link
                  key={p.id}
                  href={`/admin/products/${p.id}`}
                  className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-slate-50"
                >
                  <span className="truncate">{p.nameFr}</span>
                  <Badge tone={p.stock === 0 ? "red" : "amber"}>{p.stock}</Badge>
                </Link>
              ))}
              {lowStock.length === 0 && <p className="px-4 py-3 text-sm text-slate-500">Tout est en stock.</p>}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

function Stat({
  label,
  value,
  href,
  highlight,
}: {
  label: string;
  value: string | number;
  href: string;
  highlight?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`card block p-5 transition hover:shadow-md ${highlight ? "border-brand-200 bg-brand-50" : ""}`}
    >
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
    </Link>
  );
}
