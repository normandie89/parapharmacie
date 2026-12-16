"use server";

import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { OrderStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { int, optStr, price, str } from "@/lib/form";
import { TAGS } from "@/lib/cache-tags";
import { audit } from "@/lib/audit";
import { ORDER_STATUS } from "@/lib/labels";
import { normalizeMoroccanPhone, toNumber } from "@/lib/utils";
import type { ActionState } from "@/components/admin/action-form";

// Stock is taken when the order is placed, and given back when it is cancelled / returned.
const RELEASES_STOCK: OrderStatus[] = ["CANCELLED", "RETURNED"];
// Articles can be changed until the order is shipped
const EDITABLE: OrderStatus[] = ["NEW", "CONFIRMED"];
// An order can only move on once every article has a price
const NEEDS_PRICES: OrderStatus[] = ["CONFIRMED", "SHIPPED", "DELIVERED"];

const round = (n: number) => Math.round(n * 100) / 100;

export async function updateOrderStatus(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("orders");
  const id = str(fd, "id");
  const status = str(fd, "status") as OrderStatus;
  if (!Object.values(OrderStatus).includes(status)) return { error: "Statut invalide." };

  const order = await db.order.findUnique({ where: { id }, include: { items: true } });
  if (!order) return { error: "Commande introuvable." };
  if (order.status === status) return { error: "La commande a déjà ce statut." };
  if (NEEDS_PRICES.includes(status) && order.items.some((i) => i.priceToConfirm)) {
    return { error: "Indiquez d'abord le prix des articles « prix à confirmer » (Modifier la commande)." };
  }

  const wasReleased = RELEASES_STOCK.includes(order.status);
  const willRelease = RELEASES_STOCK.includes(status);
  const stockDelta = !wasReleased && willRelease ? 1 : wasReleased && !willRelease ? -1 : 0;

  await db.$transaction([
    db.order.update({ where: { id }, data: { status } }),
    db.orderStatusHistory.create({
      data: { orderId: id, status, note: optStr(fd, "note"), adminUserId: admin.id },
    }),
    ...(stockDelta
      ? order.items
          .filter((i) => i.productId && i.stockTracked)
          .map((i) =>
            db.product.update({
              where: { id: i.productId! },
              data: { stock: { increment: stockDelta * i.quantity } },
            }),
          )
      : []),
  ]);
  if (stockDelta) updateTag(TAGS.products);
  await audit(admin, `Commande #${order.number} : statut « ${ORDER_STATUS[status].label} »`, `/admin/orders/${id}`);
  revalidatePath(`/admin/orders/${id}`);
  return { success: "Statut mis à jour." };
}

export async function updateOrderNotes(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin("orders");
  const id = str(fd, "id");
  await db.order.update({ where: { id }, data: { adminNotes: optStr(fd, "adminNotes") } });
  revalidatePath(`/admin/orders/${id}`);
  return { success: "Notes enregistrées." };
}

/** Delivery details, shipping fee, quantities, removed or added articles. Keeps stock in step. */
export async function editOrder(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("orders");
  const id = str(fd, "id");
  const order = await db.order.findUnique({ where: { id }, include: { items: true } });
  if (!order) return { error: "Commande introuvable." };

  const fee = price(fd, "shippingFee") ?? 0;
  if (Number.isNaN(fee) || fee > 100000) return { error: "Frais de livraison invalides." };
  const address = optStr(fd, "address")?.slice(0, 500) ?? null;
  const city = optStr(fd, "city")?.slice(0, 120) ?? null;

  const editable = EDITABLE.includes(order.status);
  const changes: { itemId: string; productId: string | null; tracked: boolean; name: string; from: number; to: number; unit: number; priced: boolean }[] = [];
  if (editable) {
    for (const item of order.items) {
      if (!fd.has(`qty_${item.id}`)) continue;
      const to = Math.min(99, Math.max(0, int(fd, `qty_${item.id}`, item.quantity)));
      // Unit price: empty keeps the current one ("prix à confirmer" stays to confirm)
      const typed = price(fd, `price_${item.id}`);
      if (typed !== null && (Number.isNaN(typed) || typed > 1_000_000)) return { error: `Prix invalide pour « ${item.productName} ».` };
      const unit = typed ?? toNumber(item.unitPrice);
      const priced = typed !== null && (item.priceToConfirm || typed !== toNumber(item.unitPrice));
      if (to !== item.quantity || priced) {
        changes.push({ itemId: item.id, productId: item.productId, tracked: item.stockTracked, name: item.productName, from: item.quantity, to, unit, priced });
      }
    }
  }
  const addId = editable ? str(fd, "addProduct") : "";
  const addQty = Math.min(99, Math.max(1, int(fd, "addQty", 1)));
  const addPrice = price(fd, "addPrice");
  if (addPrice !== null && Number.isNaN(addPrice)) return { error: "Prix unitaire invalide." };
  const added = addId
    ? await db.product.findUnique({ where: { id: addId }, select: { id: true, nameFr: true, price: true, salePrice: true, priceOnRequest: true } })
    : null;
  if (addId && !added) return { error: "Produit introuvable." };
  if (added?.priceOnRequest && addPrice === null) return { error: `« ${added.nameFr} » est en prix à confirmer : indiquez son prix unitaire.` };

  const remaining = order.items.length - changes.filter((c) => c.to === 0).length + (added && !order.items.some((i) => i.productId === added.id) ? 1 : 0);
  if (remaining === 0) return { error: "La commande doit garder au moins un article. Pour l'annuler, changez son statut." };

  const log: string[] = [];
  try {
    await db.$transaction(async (tx) => {
      const take = async (productId: string | null, qty: number, name: string) => {
        if (!productId || qty === 0) return;
        if (qty > 0) {
          const r = await tx.product.updateMany({ where: { id: productId, stock: { gte: qty } }, data: { stock: { decrement: qty } } });
          if (r.count === 0) throw new Error(`STOCK:${name}`);
        } else {
          await tx.product.update({ where: { id: productId }, data: { stock: { increment: -qty } } });
        }
      };

      for (const c of changes) {
        if (c.tracked) await take(c.productId, c.to - c.from, c.name);
        if (c.to === 0) await tx.orderItem.delete({ where: { id: c.itemId } });
        else
          await tx.orderItem.update({
            where: { id: c.itemId },
            data: { quantity: c.to, unitPrice: c.unit, lineTotal: round(c.unit * c.to), ...(c.priced ? { priceToConfirm: false } : {}) },
          });
        if (c.to === 0) log.push(`retrait de ${c.name}`);
        else {
          if (c.to !== c.from) log.push(`${c.name} : ${c.from} → ${c.to}`);
          if (c.priced) log.push(`prix de ${c.name} : ${c.unit} DH`);
        }
      }

      if (added) {
        const existing = await tx.orderItem.findFirst({ where: { orderId: id, productId: added.id } });
        // "Prix à confirmer" products never take stock (same as when ordered on the site)
        if (existing ? existing.stockTracked : !added.priceOnRequest) await take(added.id, addQty, added.nameFr);
        if (existing) {
          const q = existing.quantity + addQty;
          const unit = addPrice ?? toNumber(existing.unitPrice);
          await tx.orderItem.update({
            where: { id: existing.id },
            data: { quantity: q, unitPrice: unit, lineTotal: round(unit * q), ...(addPrice !== null ? { priceToConfirm: false } : {}) },
          });
        } else {
          const unit = addPrice ?? toNumber(added.salePrice ?? added.price);
          await tx.orderItem.create({
            data: {
              orderId: id,
              productId: added.id,
              productName: added.nameFr,
              unitPrice: unit,
              quantity: addQty,
              lineTotal: round(unit * addQty),
              stockTracked: !added.priceOnRequest,
            },
          });
        }
        log.push(`ajout de ${added.nameFr} x ${addQty}`);
      }

      const items = await tx.orderItem.findMany({ where: { orderId: id } });
      const subtotal = round(items.reduce((n, i) => n + toNumber(i.lineTotal), 0));
      await tx.order.update({ where: { id }, data: { subtotal, shippingFee: fee, total: round(subtotal + fee), address, city } });
    });
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("STOCK:")) return { error: `Stock insuffisant pour « ${e.message.slice(6)} ».` };
    throw e;
  }

  if (toNumber(order.shippingFee) !== fee) log.push(`livraison ${fee} DH`);
  if ((order.address ?? null) !== address || (order.city ?? null) !== city) log.push("adresse de livraison");
  if (changes.length || added) updateTag(TAGS.products);
  if (log.length) await audit(admin, `Commande #${order.number} modifiée : ${log.join(", ")}`, `/admin/orders/${id}`);
  revalidatePath(`/admin/orders/${id}`);
  return { success: "Commande mise à jour." };
}

export async function deleteOrder(fd: FormData) {
  const admin = await requireAdmin("orders");
  if (admin.role !== "SUPER_ADMIN") redirect("/admin/orders");
  const order = await db.order.delete({ where: { id: str(fd, "id") } });
  await audit(admin, `Commande #${order.number} supprimée`);
  redirect("/admin/orders");
}

// ─────────────── Blocked numbers (fake or refused orders) ───────────────

export async function blockPhone(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("orders");
  const phone = normalizeMoroccanPhone(str(fd, "phone"));
  if (!phone) return { error: "Numéro de téléphone invalide." };
  const reason = optStr(fd, "reason")?.slice(0, 300) ?? null;
  await db.blockedPhone.upsert({ where: { phone }, update: { reason }, create: { phone, reason, createdBy: admin.name } });
  await audit(admin, `Numéro bloqué : ${phone}${reason ? ` (${reason})` : ""}`, "/admin/orders/blocked");
  revalidatePath("/admin/orders", "layout");
  return { success: `${phone} ne peut plus commander sur le site.` };
}

export async function unblockPhone(fd: FormData) {
  const admin = await requireAdmin("orders");
  const phone = str(fd, "phone");
  await db.blockedPhone.deleteMany({ where: { phone } });
  await audit(admin, `Numéro débloqué : ${phone}`, "/admin/orders/blocked");
  revalidatePath("/admin/orders", "layout");
}
