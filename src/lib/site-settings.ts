import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "./db";
import { TAGS } from "./cache-tags";
import { site } from "@/config/site";

// Shop details and alert settings, edited in Admin > Paramètres.
// Stored as one JSON row in Setting; any missing value falls back to src/config/site.ts.

/** Only this exact shape is accepted, so the ID is safe to put inside a script */
export const GTM_ID = /^GTM-[A-Z0-9]{4,12}$/;

export const SITE_SETTINGS_KEY = "site_settings";

export type SiteSettings = {
  phone: string;
  whatsapp: string; // international format, digits only (212…)
  email: string;
  address: string;
  mapsUrl: string;
  ice: string;
  hoursFr: string;
  hoursAr: string;
  // Alerts
  notifyEmail: string; // where new orders and messages are emailed
  telegramChatId: string;
  notifyOrders: boolean;
  notifyMessages: boolean;
  // Tracking
  gtmId: string; // Google Tag Manager container, e.g. GTM-ABC1234 (empty = off)
  // Delivery and returns, used in the product schema for Google (Merchant listings)
  deliveryFee: string; // MAD for all of Morocco, "0" = free, "" = not set (no shipping details in the schema)
  deliveryDaysMin: number;
  deliveryDaysMax: number;
  returnDays: number; // 0 = no returns
  returnFees: string; // "free" | "customer" | "" (not set: no return policy in the schema)
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  phone: site.phone,
  whatsapp: site.whatsapp,
  email: site.email,
  address: site.address,
  mapsUrl: site.mapsUrl,
  ice: site.ice,
  hoursFr: site.hours,
  hoursAr: "",
  notifyEmail: "",
  telegramChatId: "",
  notifyOrders: true,
  notifyMessages: true,
  gtmId: "",
  deliveryFee: "",
  deliveryDaysMin: 2,
  deliveryDaysMax: 5,
  returnDays: 14,
  returnFees: "",
};

export function parseSiteSettings(raw: string | null | undefined): SiteSettings {
  let stored: Partial<SiteSettings> = {};
  try {
    const v: unknown = raw ? JSON.parse(raw) : {};
    if (v && typeof v === "object") stored = v as Partial<SiteSettings>;
  } catch {}
  const out = { ...DEFAULT_SITE_SETTINGS };
  for (const k of Object.keys(out) as (keyof SiteSettings)[]) {
    const v = stored[k];
    if (typeof v === typeof out[k]) (out as Record<string, unknown>)[k] = v;
  }
  if (!GTM_ID.test(out.gtmId)) out.gtmId = "";
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(out.deliveryFee)) out.deliveryFee = "";
  if (!["free", "customer"].includes(out.returnFees)) out.returnFees = "";
  return out;
}

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.settings);
  const row = await db.setting.findUnique({ where: { key: SITE_SETTINGS_KEY } });
  return parseSiteSettings(row?.value);
}

/** Uncached read, for alerts sent right after a change */
export async function readSiteSettings(): Promise<SiteSettings> {
  const row = await db.setting.findUnique({ where: { key: SITE_SETTINGS_KEY } });
  return parseSiteSettings(row?.value);
}
