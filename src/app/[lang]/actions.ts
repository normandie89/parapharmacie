"use server";

import { updateTag } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { TAGS } from "@/lib/cache-tags";
import { isLocale, type Locale } from "@/i18n/config";
import fr from "@/i18n/dictionaries/fr";
import ar from "@/i18n/dictionaries/ar";
import { normalizeMoroccanPhone, toNumber } from "@/lib/utils";
import { clientIp, hit, keyOf } from "@/lib/rate-limit";
import { notifyNewOrder, notifyNewReview, notifyNewSubmission } from "@/lib/notify";
import type { AnalyticsItem } from "@/lib/analytics";

export type StoreFormState =
  | { ok: true; orderNumber?: number; purchase?: { transaction_id: string; value: number; items: AnalyticsItem[] } }
  | { ok: false; error: string; fieldErrors?: Partial<Record<"name" | "phone" | "message", string>>; refresh?: boolean }
  | undefined;

const dicts = { fr, ar };

function localeOf(fd: FormData): Locale {
  const l = String(fd.get("locale") ?? "");
  return isLocale(l) ? l : "fr";
}

/** Spam trap: a hidden field humans never fill */
function isBot(fd: FormData) {
  return String(fd.get("website") ?? "") !== "";
}

// Limits per order (bigger orders: by phone)
const MAX_LINES = 20;
const MAX_QTY_PER_LINE = 10;
const MAX_UNITS = 30;

const cartSchema = z
  .array(z.object({ productId: z.string().min(1).max(50), quantity: z.number().int().min(1).max(MAX_QTY_PER_LINE) }))
  .min(1)
  .max(MAX_LINES)
  .refine((lines) => lines.reduce((n, l) => n + l.quantity, 0) <= MAX_UNITS)
  .refine((lines) => new Set(lines.map((l) => l.productId)).size === lines.length);

const HOUR = 60 * 60;
/** Too many orders or messages from the same visitor or phone number */
async function overLimit(kind: "order" | "contact", phone: string) {
  const [perIp, perPhone] = await Promise.all([
    hit(keyOf(kind, "ip", await clientIp()), HOUR),
    hit(keyOf(kind, "phone", phone), HOUR),
  ]);
  return kind === "order" ? perIp > 5 || perPhone > 3 : perIp > 5 || perPhone > 5;
}

// ─────────────── Place an order (cash on delivery) ───────────────

export async function placeOrder(_prev: StoreFormState, fd: FormData): Promise<StoreFormState> {
  const locale = localeOf(fd);
  const t = dicts[locale];
  if (isBot(fd)) return { ok: true, orderNumber: 0 };

  const name = String(fd.get("name") ?? "").trim().slice(0, 120);
  const phone = normalizeMoroccanPhone(String(fd.get("phone") ?? ""));
  const message = String(fd.get("message") ?? "").trim().slice(0, 2000) || null;

  const fieldErrors: NonNullable<Extract<StoreFormState, { ok: false }>["fieldErrors"]> = {};
  if (!name) fieldErrors.name = t.errors.required;
  if (!phone) fieldErrors.phone = t.errors.phone;
  if (Object.keys(fieldErrors).length) return { ok: false, error: t.errors.generic, fieldErrors };

  let cart: z.infer<typeof cartSchema>;
  try {
    const raw = String(fd.get("cart") ?? "[]");
    const data: unknown = raw.length > 10_000 ? null : JSON.parse(raw);
    if (!Array.isArray(data) || data.length === 0) return { ok: false, error: t.errors.cartEmpty };
    const parsed = cartSchema.safeParse(data);
    if (!parsed.success) return { ok: false, error: t.errors.cartLimit };
    cart = parsed.data;
  } catch {
    return { ok: false, error: t.errors.cartEmpty };
  }
  if (await overLimit("order", phone!)) return { ok: false, error: t.errors.tooMany };
  // Numbers blocked by the team after fake or refused orders
  if (await db.blockedPhone.findUnique({ where: { phone: phone! } })) return { ok: false, error: t.errors.blocked };

  // Prices and stock always come from the database, never from the browser.
  // "Prix à confirmer" products have no price and no stock check: the team gives the price on the call.
  const products = await db.product.findMany({
    where: { id: { in: cart.map((c) => c.productId) }, status: "PUBLISHED" },
    select: { id: true, nameFr: true, price: true, salePrice: true, stock: true, priceOnRequest: true },
  });
  const lines = cart.map((c) => ({ ...c, product: products.find((p) => p.id === c.productId) }));
  if (lines.some((l) => !l.product || (!l.product.priceOnRequest && l.product.stock < l.quantity))) {
    return { ok: false, error: t.errors.unavailable, refresh: true };
  }

  const items = lines.map(({ product, quantity }) => {
    const toConfirm = product!.priceOnRequest;
    const unit = toConfirm ? 0 : toNumber(product!.salePrice ?? product!.price);
    return {
      productId: product!.id,
      productName: product!.nameFr,
      unitPrice: unit,
      quantity,
      lineTotal: Math.round(unit * quantity * 100) / 100,
      priceToConfirm: toConfirm,
      stockTracked: !toConfirm,
    };
  });
  const subtotal = items.reduce((n, i) => n + i.lineTotal, 0);

  try {
    const order = await db.$transaction(async (tx) => {
      // Decrement stock only if enough is left (protects against two simultaneous orders)
      for (const item of items) {
        if (!item.stockTracked) continue;
        const res = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (res.count === 0) throw new Error("OUT_OF_STOCK");
      }
      return tx.order.create({
        data: {
          customerName: name,
          phone: phone!,
          message,
          locale,
          subtotal,
          total: subtotal,
          items: { create: items },
          history: { create: { status: "NEW", note: "Commande passée sur le site" } },
        },
      });
    });
    updateTag(TAGS.products);
    after(() => notifyNewOrder(order.id).catch((e) => console.error("Order alert failed:", e)));
    // For Google Analytics: "prix à confirmer" articles count at 0 until the team sets their price
    const purchase = {
      transaction_id: String(order.number),
      value: subtotal,
      items: items.map((i) => ({ item_id: i.productId, item_name: i.productName, price: i.unitPrice, quantity: i.quantity })),
    };
    return { ok: true, orderNumber: order.number, purchase };
  } catch (e) {
    if (e instanceof Error && e.message === "OUT_OF_STOCK") {
      return { ok: false, error: t.errors.unavailable, refresh: true };
    }
    console.error(e);
    return { ok: false, error: t.errors.generic };
  }
}

// ─────────────── Contact form ───────────────

export async function submitContact(_prev: StoreFormState, fd: FormData): Promise<StoreFormState> {
  const t = dicts[localeOf(fd)];
  if (isBot(fd)) return { ok: true };

  const name = String(fd.get("name") ?? "").trim().slice(0, 120);
  const phone = normalizeMoroccanPhone(String(fd.get("phone") ?? ""));
  const product = String(fd.get("product") ?? "").trim().slice(0, 300);
  const typed = String(fd.get("message") ?? "").trim().slice(0, 3000);
  // Price request from a product page: the product is part of the message
  const message = product ? `Demande de prix : ${product}${typed ? `\n\n${typed}` : ""}` : typed;
  const emailRaw = String(fd.get("email") ?? "").trim();
  const email = z.email().safeParse(emailRaw).success ? emailRaw : null;
  const type = product || fd.get("type") === "PRODUCT_REQUEST" ? "PRODUCT_REQUEST" : "CONTACT";

  const fieldErrors: NonNullable<Extract<StoreFormState, { ok: false }>["fieldErrors"]> = {};
  if (!name) fieldErrors.name = t.errors.required;
  if (!phone) fieldErrors.phone = t.errors.phone;
  if (!message) fieldErrors.message = t.errors.required;
  if (Object.keys(fieldErrors).length) return { ok: false, error: t.errors.generic, fieldErrors };
  if (await overLimit("contact", phone!)) return { ok: false, error: t.errors.tooMany };

  const sub = await db.formSubmission.create({ data: { type, name, phone: phone!, email, message } });
  after(() => notifyNewSubmission(sub.id).catch((e) => console.error("Message alert failed:", e)));
  return { ok: true };
}

// ─────────────── Customer review (shown after approval) ───────────────

export type ReviewFormState =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Partial<Record<"name" | "rating" | "comment" | "phone", string>> }
  | undefined;

export async function submitReview(_prev: ReviewFormState, fd: FormData): Promise<ReviewFormState> {
  const locale = localeOf(fd);
  const t = dicts[locale];
  if (isBot(fd)) return { ok: true };

  const productId = String(fd.get("productId") ?? "").slice(0, 50);
  const name = String(fd.get("name") ?? "").trim().replace(/\s+/g, " ").slice(0, 60);
  const city = String(fd.get("city") ?? "").trim().slice(0, 60) || null;
  const comment = String(fd.get("comment") ?? "").trim().slice(0, 1500);
  const rating = Number(fd.get("rating"));
  const phoneRaw = String(fd.get("phone") ?? "").trim();
  const phone = phoneRaw ? normalizeMoroccanPhone(phoneRaw) : null;

  const fieldErrors: NonNullable<Extract<ReviewFormState, { ok: false }>["fieldErrors"]> = {};
  if (name.length < 2) fieldErrors.name = t.errors.required;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) fieldErrors.rating = t.reviews.ratingRequired;
  if (comment.length < 10) fieldErrors.comment = t.reviews.commentTooShort;
  if (phoneRaw && !phone) fieldErrors.phone = t.errors.phone;
  if (Object.keys(fieldErrors).length) return { ok: false, error: t.errors.generic, fieldErrors };

  if ((await hit(keyOf("review", "ip", await clientIp()), HOUR)) > 3) return { ok: false, error: t.errors.tooMany };

  const product = await db.product.findFirst({ where: { id: productId, status: "PUBLISHED" }, select: { id: true } });
  if (!product) return { ok: false, error: t.errors.generic };

  // "Achat vérifié": this phone number received an order containing the product
  const verified = phone
    ? (await db.order.count({ where: { phone, status: "DELIVERED", items: { some: { productId } } } })) > 0
    : false;

  const review = await db.review.create({
    data: { productId, name, city, phone, rating, comment, locale, verified },
  });
  after(() => notifyNewReview(review.id).catch((e) => console.error("Review alert failed:", e)));
  return { ok: true };
}
