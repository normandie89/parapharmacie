import "server-only";
import nodemailer from "nodemailer";
import { db } from "./db";
import { siteUrl } from "./seo";
import { readSiteSettings } from "./site-settings";
import { formatPrice } from "./utils";

// Alerts for the team: an email (SMTP_* variables) and/or a Telegram message
// (TELEGRAM_BOT_TOKEN variable + chat id in Admin > Paramètres).
// Secrets stay in environment variables, never in the database.

export function emailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}
export function telegramConfigured() {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN);
}

export async function sendEmail(to: string, subject: string, text: string) {
  if (!emailConfigured()) throw new Error("Email non configuré (variables SMTP_HOST, SMTP_USER, SMTP_PASS).");
  const port = Number(process.env.SMTP_PORT) || 465;
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  // Customer input goes in the body only: headers carry fixed text and numbers
  await transport.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject: subject.replace(/[\r\n]+/g, " ").slice(0, 200),
    text,
  });
}

function telegramApi(method: string) {
  return `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`;
}

export async function sendTelegram(chatId: string, text: string) {
  if (!telegramConfigured()) throw new Error("Telegram non configuré (variable TELEGRAM_BOT_TOKEN).");
  const res = await fetch(telegramApi("sendMessage"), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: text.slice(0, 4000), disable_web_page_preview: true }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { description?: string } | null;
    throw new Error(`Telegram : ${body?.description ?? res.status}`);
  }
}

/** Chat ids of the people who wrote to the bot recently (to fill in the setting) */
export async function telegramRecentChats(): Promise<{ id: string; name: string }[]> {
  if (!telegramConfigured()) throw new Error("Telegram non configuré (variable TELEGRAM_BOT_TOKEN).");
  const res = await fetch(telegramApi("getUpdates"), { signal: AbortSignal.timeout(10_000), cache: "no-store" });
  const data = (await res.json()) as {
    ok: boolean;
    description?: string;
    result?: { message?: { chat: { id: number; first_name?: string; last_name?: string; title?: string; username?: string } } }[];
  };
  if (!data.ok) throw new Error(`Telegram : ${data.description ?? res.status}`);
  const chats = new Map<string, string>();
  for (const u of data.result ?? []) {
    const c = u.message?.chat;
    if (c) chats.set(String(c.id), c.title || [c.first_name, c.last_name].filter(Boolean).join(" ") || c.username || String(c.id));
  }
  return [...chats].map(([id, name]) => ({ id, name }));
}

/** Sends to every configured channel; failures are logged, never thrown */
async function broadcast(subject: string, text: string) {
  const s = await readSiteSettings();
  const jobs: Promise<unknown>[] = [];
  const to = s.notifyEmail || process.env.SMTP_USER || "";
  if (emailConfigured() && to) jobs.push(sendEmail(to, subject, text));
  if (telegramConfigured() && s.telegramChatId) jobs.push(sendTelegram(s.telegramChatId, `${subject}\n\n${text}`));
  const results = await Promise.allSettled(jobs);
  for (const r of results) if (r.status === "rejected") console.error("Alert failed:", r.reason);
}

export async function notifyNewOrder(orderId: string) {
  const s = await readSiteSettings();
  if (!s.notifyOrders) return;
  const o = await db.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!o) return;
  const lines = o.items.map((i) => `- ${i.productName} x ${i.quantity} : ${i.priceToConfirm ? "PRIX À CONFIRMER" : formatPrice(i.lineTotal)}`).join("\n");
  const toConfirm = o.items.filter((i) => i.priceToConfirm).length;
  const text = [
    `Client : ${o.customerName}`,
    `Téléphone : ${o.phone}`,
    "",
    lines,
    "",
    `Total : ${formatPrice(o.total)} (hors livraison)${toConfirm ? `\n${toConfirm} article(s) en prix à confirmer : donnez le prix au client lors de l'appel.` : ""}`,
    o.message ? `\nMessage du client :\n${o.message}` : "",
    `\n${siteUrl()}/admin/orders/${o.id}`,
  ].join("\n");
  await broadcast(`Nouvelle commande #${o.number} - ${toConfirm ? "prix à confirmer" : formatPrice(o.total)}`, text);
}

export async function notifyNewSubmission(id: string) {
  const s = await readSiteSettings();
  if (!s.notifyMessages) return;
  const m = await db.formSubmission.findUnique({ where: { id } });
  if (!m) return;
  const kind = m.type === "PRODUCT_REQUEST" ? "Demande de prix" : "Nouveau message";
  const text = [
    `Nom : ${m.name}`,
    `Téléphone : ${m.phone}`,
    m.email ? `Email : ${m.email}` : "",
    "",
    m.message,
    `\n${siteUrl()}/admin/submissions/${m.id}`,
  ].filter((l, i) => l || i > 2).join("\n");
  await broadcast(kind, text);
}

export async function notifyNewReview(id: string) {
  const s = await readSiteSettings();
  if (!s.notifyMessages) return;
  const r = await db.review.findUnique({ where: { id }, include: { product: { select: { nameFr: true } } } });
  if (!r) return;
  const text = [
    `Produit : ${r.product.nameFr}`,
    `Note : ${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)} (${r.rating}/5)`,
    `Nom : ${r.name}${r.city ? `, ${r.city}` : ""}${r.verified ? " (achat vérifié)" : ""}`,
    "",
    r.comment,
    `\nÀ valider : ${siteUrl()}/admin/reviews`,
  ].join("\n");
  await broadcast("Nouvel avis client", text);
}
