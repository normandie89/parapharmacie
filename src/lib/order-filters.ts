import "server-only";
import type { OrderStatus, Prisma } from "@prisma/client";
import { ORDER_STATUS } from "./labels";

/** Filters of the order list (?q=&status=&from=&to=&ids=), shared by the export and the delivery slips */
export function orderWhere(sp: URLSearchParams): Prisma.OrderWhereInput {
  const q = (sp.get("q") ?? "").trim();
  const st = sp.get("status") ?? "";
  const status = st in ORDER_STATUS ? (st as OrderStatus) : undefined;
  const day = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
  const from = day(sp.get("from"));
  const to = day(sp.get("to"));
  const ids = (sp.get("ids") ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 200);
  return {
    ...(ids.length ? { id: { in: ids } } : {}),
    ...(status ? { status } : {}),
    ...(from || to
      ? { createdAt: { ...(from && { gte: new Date(`${from}T00:00:00`) }), ...(to && { lte: new Date(`${to}T23:59:59.999`) }) } }
      : {}),
    ...(q
      ? {
          OR: [
            { customerName: { contains: q, mode: "insensitive" } },
            { phone: { contains: q.replace(/\s/g, "") } },
            ...(/^\d+$/.test(q) && Number(q) < 2 ** 31 ? [{ number: Number(q) }] : []),
          ],
        }
      : {}),
  };
}
