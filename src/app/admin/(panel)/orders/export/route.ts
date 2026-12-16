import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ORDER_STATUS } from "@/lib/labels";
import { orderWhere } from "@/lib/order-filters";
import { audit } from "@/lib/audit";
import { toNumber } from "@/lib/utils";

// Orders as a CSV file that opens in Excel (semicolons, UTF-8 with BOM), with the list's filters.
export async function GET(req: Request) {
  const admin = await requireAdmin("orders");
  const sp = new URL(req.url).searchParams;
  const orders = await db.order.findMany({
    where: orderWhere(sp),
    orderBy: { createdAt: "desc" },
    take: 5000,
    include: { items: true },
  });

  // Quotes values, and neutralises cells Excel would run as formulas
  const cell = (v: unknown) => {
    let s = v === null || v === undefined ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const num = (v: unknown) => toNumber(v as number).toFixed(2).replace(".", ",");
  const date = (d: Date) => d.toLocaleString("fr-FR", { timeZone: "Africa/Casablanca" });

  const head = ["N°", "Date", "Statut", "Client", "Téléphone", "Ville", "Adresse", "Articles", "Quantité", "Sous-total", "Livraison", "Total", "Message client", "Notes internes"];
  const rows = orders.map((o) => [
    o.number,
    date(o.createdAt),
    ORDER_STATUS[o.status].label,
    o.customerName,
    o.phone,
    o.city,
    o.address,
    o.items.map((i) => `${i.productName} x ${i.quantity}${i.priceToConfirm ? " (prix à confirmer)" : ""}`).join(" | "),
    o.items.reduce((n, i) => n + i.quantity, 0),
    num(o.subtotal),
    num(o.shippingFee),
    num(o.total),
    o.message,
    o.adminNotes,
  ]);
  const csv = "﻿" + [head, ...rows].map((r) => r.map(cell).join(";")).join("\r\n");
  await audit(admin, `Export de ${orders.length} commande(s)`);

  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="commandes-${stamp}.csv"`,
      "cache-control": "no-store",
    },
  });
}
