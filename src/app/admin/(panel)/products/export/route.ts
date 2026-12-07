import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { toCsv } from "@/lib/csv";
import { PRODUCT_STATUS } from "@/lib/labels";
import { productWhere, readProductFilters } from "@/lib/product-filters";
import { toNumber } from "@/lib/utils";

// Products as an Excel file (CSV), with the list's filters. Edit prices, stock and
// statuses in Excel, then import the file back from Admin > Produits > Modification en masse.
export async function GET(req: Request) {
  const admin = await requireAdmin("catalog");
  const sp = new URL(req.url).searchParams;
  const products = await db.product.findMany({
    where: productWhere(readProductFilters((k) => sp.get(k))),
    orderBy: { nameFr: "asc" },
    include: { brand: { select: { name: true } }, collections: { select: { nameFr: true } } },
  });
  const money = (v: unknown) => (v === null || v === undefined ? "" : toNumber(v as number).toFixed(2).replace(".", ","));
  const csv = toCsv([
    ["id", "Référence", "Nom", "Marque", "Collections", "Prix", "Prix promo", "Prix sur demande", "Stock", "Statut"],
    ...products.map((p) => [
      p.id,
      p.sku,
      p.nameFr,
      p.brand?.name,
      p.collections.map((c) => c.nameFr).join(", "),
      money(p.price),
      money(p.salePrice),
      p.priceOnRequest ? "oui" : "non",
      p.stock,
      PRODUCT_STATUS[p.status].label,
    ]),
  ]);
  await audit(admin, `Export Excel de ${products.length} produit(s)`);
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="produits-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
