import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { orderWhere } from "@/lib/order-filters";
import { getSiteSettings } from "@/lib/site-settings";
import { formatDate, formatPrice } from "@/lib/utils";
import { PrintButton } from "@/components/admin/print-button";

export const metadata: Metadata = { title: "Bordereaux de livraison" };

// Delivery slips, two per A4 page: one order (?ids=) or the order list's filters.
export default async function SlipsPage({ searchParams }: PageProps<"/admin/print/slips">) {
  await requireAdmin("orders");
  const sp = await searchParams;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string") params.set(k, v);
  const [orders, shop] = await Promise.all([
    db.order.findMany({ where: orderWhere(params), orderBy: { number: "asc" }, take: 100, include: { items: true } }),
    getSiteSettings(),
  ]);

  return (
    <div className="mx-auto max-w-[210mm] bg-white p-6 text-black print:p-0">
      <style>{`@page { size: A4; margin: 10mm; } .slip { break-inside: avoid; } .slip + .slip { margin-top: 8mm; } .slip:nth-of-type(2n) { break-after: page; }`}</style>
      <div className="mb-6 flex items-center justify-between print:hidden">
        <p className="text-sm text-neutral-600">
          {orders.length} bordereau(x){orders.length === 100 ? " (100 maximum, affinez les filtres)" : ""}
        </p>
        <PrintButton label="Imprimer" />
      </div>
      {orders.length === 0 && <p className="text-sm">Aucune commande pour ces filtres.</p>}
      {orders.map((o) => (
        <section key={o.id} className="slip border border-black p-5 text-sm">
          <header className="flex items-start justify-between gap-4 border-b border-black pb-3">
            <div>
              <p className="text-lg font-bold">Pharmacie Para</p>
              <p>{shop.phone} · {shop.address}</p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wide">Bordereau de livraison</p>
              <p className="text-2xl font-bold">#{o.number}</p>
              <p>{formatDate(o.createdAt)}</p>
            </div>
          </header>

          <div className="grid grid-cols-2 gap-4 py-3">
            <div>
              <p className="text-xs uppercase tracking-wide text-neutral-500">Destinataire</p>
              <p className="text-base font-semibold">{o.customerName}</p>
              <p className="text-base font-semibold">{o.phone}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-neutral-500">Adresse</p>
              <p className="text-base font-semibold">{o.city || "Ville : ____________"}</p>
              <p className="whitespace-pre-line">{o.address || "______________________________"}</p>
            </div>
          </div>

          <table className="w-full border-t border-black text-left">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-neutral-500">
                <th className="py-1.5 font-medium">Article</th>
                <th className="py-1.5 text-center font-medium">Qté</th>
                <th className="py-1.5 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {o.items.map((i) => (
                <tr key={i.id} className="border-t border-neutral-200">
                  <td className="py-1.5">{i.productName}</td>
                  <td className="py-1.5 text-center">{i.quantity}</td>
                  <td className="py-1.5 text-right">{i.priceToConfirm ? "À confirmer" : formatPrice(i.lineTotal)}</td>
                </tr>
              ))}
              {Number(o.shippingFee) > 0 && (
                <tr className="border-t border-neutral-200">
                  <td className="py-1.5">Livraison</td>
                  <td />
                  <td className="py-1.5 text-right">{formatPrice(o.shippingFee)}</td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="mt-3 flex items-end justify-between gap-4 border-t border-black pt-3">
            <div className="max-w-[60%]">
              {o.message && <p className="text-xs"><span className="font-semibold">Message :</span> {o.message}</p>}
              <p className="mt-6 text-xs">Signature du client : ______________________</p>
            </div>
            <div className="border-2 border-black px-4 py-2 text-right">
              <p className="text-xs uppercase tracking-wide">À encaisser</p>
              <p className="text-2xl font-bold">{formatPrice(o.total)}</p>
              {o.items.some((i) => i.priceToConfirm) && <p className="text-xs">+ prix à confirmer</p>}
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
