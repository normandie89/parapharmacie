"use server";

import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { OrderStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { optStr, str } from "@/lib/form";
import { TAGS } from "@/lib/cache-tags";
import type { ActionState } from "@/components/admin/action-form";

// Stock is taken when the order is placed, and given back when it is cancelled / returned.
const RELEASES_STOCK: OrderStatus[] = ["CANCELLED", "RETURNED"];

export async function updateOrderStatus(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("orders");
  const id = str(fd, "id");
  const status = str(fd, "status") as OrderStatus;
  if (!Object.values(OrderStatus).includes(status)) return { error: "Statut invalide." };

  const order = await db.order.findUnique({ where: { id }, include: { items: true } });
  if (!order) return { error: "Commande introuvable." };
  if (order.status === status) return { error: "La commande a déjà ce statut." };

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
          .filter((i) => i.productId)
          .map((i) =>
            db.product.update({
              where: { id: i.productId! },
              data: { stock: { increment: stockDelta * i.quantity } },
            }),
          )
      : []),
  ]);
  if (stockDelta) updateTag(TAGS.products);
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

export async function deleteOrder(fd: FormData) {
  const admin = await requireAdmin("orders");
  if (admin.role !== "SUPER_ADMIN") redirect("/admin/orders");
  await db.order.delete({ where: { id: str(fd, "id") } });
  redirect("/admin/orders");
}
