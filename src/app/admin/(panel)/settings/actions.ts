"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { bool, str } from "@/lib/form";
import { TAGS } from "@/lib/cache-tags";
import { audit } from "@/lib/audit";
import { GTM_ID, SITE_SETTINGS_KEY, readSiteSettings, type SiteSettings } from "@/lib/site-settings";
import { emailConfigured, sendEmail, sendTelegram, telegramConfigured, telegramRecentChats } from "@/lib/notify";
import type { ActionState } from "@/components/admin/action-form";

async function save(s: SiteSettings) {
  const value = JSON.stringify(s);
  await db.setting.upsert({ where: { key: SITE_SETTINGS_KEY }, update: { value }, create: { key: SITE_SETTINGS_KEY, value } });
  updateTag(TAGS.settings);
  revalidatePath("/admin/settings");
}

const isEmail = (v: string) => z.email().safeParse(v).success;

export async function saveShopDetails(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("settings");
  const s = await readSiteSettings();
  const phone = str(fd, "phone").slice(0, 40);
  const whatsapp = str(fd, "whatsapp").replace(/\D/g, "").replace(/^00/, "").replace(/^0(?=[5-7]\d{8}$)/, "212");
  const email = str(fd, "email").slice(0, 120);
  const mapsUrl = str(fd, "mapsUrl").slice(0, 500);
  if (!phone) return { error: "Le téléphone est obligatoire." };
  if (!/^\d{8,15}$/.test(whatsapp)) return { error: "Numéro WhatsApp invalide (ex : 212612345678 ou 0612345678)." };
  if (email && !isEmail(email)) return { error: "Adresse email invalide." };
  if (mapsUrl && !/^https:\/\/\S+$/.test(mapsUrl)) return { error: "Le lien Google Maps doit commencer par https://" };
  await save({
    ...s,
    phone,
    whatsapp,
    email,
    address: str(fd, "address").slice(0, 300),
    mapsUrl,
    ice: str(fd, "ice").slice(0, 40),
    hoursFr: str(fd, "hoursFr").slice(0, 200),
    hoursAr: str(fd, "hoursAr").slice(0, 200),
  });
  await audit(admin, "Coordonnées de la boutique modifiées", "/admin/settings");
  return { success: "Coordonnées enregistrées. Le site est à jour." };
}

export async function saveAlerts(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("settings");
  const s = await readSiteSettings();
  const notifyEmail = str(fd, "notifyEmail").slice(0, 300);
  const emails = notifyEmail.split(",").map((e) => e.trim()).filter(Boolean);
  if (emails.some((e) => !isEmail(e))) return { error: "Adresse email invalide (plusieurs adresses : séparez-les par des virgules)." };
  const telegramChatId = str(fd, "telegramChatId");
  if (telegramChatId && !/^-?\d{3,20}$/.test(telegramChatId)) return { error: "Identifiant Telegram invalide (un nombre)." };
  await save({ ...s, notifyEmail: emails.join(", "), telegramChatId, notifyOrders: bool(fd, "notifyOrders"), notifyMessages: bool(fd, "notifyMessages") });
  await audit(admin, "Réglages des alertes modifiés", "/admin/settings");
  return { success: "Réglages des alertes enregistrés." };
}

export async function saveTracking(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("settings");
  const s = await readSiteSettings();
  const gtmId = str(fd, "gtmId").toUpperCase().replace(/\s/g, "");
  if (gtmId && !GTM_ID.test(gtmId)) return { error: "Identifiant invalide : il commence par GTM- (ex : GTM-ABC1234)." };
  await save({ ...s, gtmId });
  await audit(admin, gtmId ? `Google Tag Manager activé (${gtmId})` : "Google Tag Manager désactivé", "/admin/settings");
  return { success: gtmId ? "Google Tag Manager est actif sur le site." : "Google Tag Manager est désactivé." };
}

export async function sendTestAlert(_prev: ActionState): Promise<ActionState> {
  await requireAdmin("settings");
  const s = await readSiteSettings();
  const done: string[] = [];
  const errors: string[] = [];
  const text = "Test : les alertes de Pharmacie Para fonctionnent. Vous recevrez ici les nouvelles commandes et les messages.";
  const to = s.notifyEmail || process.env.SMTP_USER || "";
  if (emailConfigured() && to) {
    await sendEmail(to, "Test des alertes Pharmacie Para", text).then(() => done.push(`email à ${to}`), (e: Error) => errors.push(`Email : ${e.message}`));
  }
  if (telegramConfigured() && s.telegramChatId) {
    await sendTelegram(s.telegramChatId, text).then(() => done.push("Telegram"), (e: Error) => errors.push(e.message));
  }
  if (!done.length && !errors.length) return { error: "Aucun canal configuré : voir les instructions ci-dessous." };
  if (errors.length) return { error: `${done.length ? `Envoyé : ${done.join(", ")}. ` : ""}Échec : ${errors.join(" · ")}` };
  return { success: `Test envoyé : ${done.join(", ")}.` };
}

/** Reads who wrote to the bot: with one person, their chat id is saved directly */
export async function detectTelegramChat(_prev: ActionState): Promise<ActionState> {
  const admin = await requireAdmin("settings");
  try {
    const chats = await telegramRecentChats();
    if (chats.length === 0) return { error: "Aucun message reçu : ouvrez votre bot dans Telegram, envoyez-lui « bonjour », puis réessayez." };
    if (chats.length > 1) return { success: `Plusieurs conversations : ${chats.map((c) => `${c.name} = ${c.id}`).join(" · ")}. Copiez le bon numéro dans le champ.` };
    const s = await readSiteSettings();
    await save({ ...s, telegramChatId: chats[0].id });
    await audit(admin, "Telegram relié aux alertes", "/admin/settings");
    return { success: `Telegram relié à ${chats[0].name}. Envoyez un test pour vérifier.` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Telegram injoignable." };
  }
}

export async function saveShipping(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("settings");
  const s = await readSiteSettings();
  const feeRaw = str(fd, "deliveryFee").replace(",", ".").replace(/\s|MAD|DH/gi, "");
  if (feeRaw && !/^\d{1,5}(\.\d{1,2})?$/.test(feeRaw)) return { error: "Frais de livraison : un montant en dirhams, ex : 30 (0 = gratuite)." };
  const int = (k: string, min: number, max: number, def: number) => {
    const n = Number(str(fd, k));
    return Number.isInteger(n) && n >= min && n <= max ? n : def;
  };
  const deliveryDaysMin = int("deliveryDaysMin", 0, 30, s.deliveryDaysMin);
  const deliveryDaysMax = Math.max(deliveryDaysMin, int("deliveryDaysMax", 0, 60, s.deliveryDaysMax));
  const returnDays = int("returnDays", 0, 365, s.returnDays);
  const returnFees = ["free", "customer"].includes(str(fd, "returnFees")) ? str(fd, "returnFees") : "";
  await save({ ...s, deliveryFee: feeRaw, deliveryDaysMin, deliveryDaysMax, returnDays, returnFees });
  updateTag(TAGS.products);
  await audit(admin, "Livraison et retours modifiés (données Google)", "/admin/settings");
  return { success: "Enregistré. Les fiches produits avec un prix l'indiquent maintenant à Google." };
}
