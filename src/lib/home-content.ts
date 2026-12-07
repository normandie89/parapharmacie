import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "./db";
import { TAGS } from "./cache-tags";
import { homeContent, type HomeContent } from "@/content/home";
import type { Locale } from "@/i18n/config";
import fr from "@/i18n/dictionaries/fr";
import ar from "@/i18n/dictionaries/ar";

// Home page texts and the top announcement bar, edited in Admin > Page d'accueil.
// Only what was edited is stored (Setting "home_content"); everything else comes
// from src/content/home.ts and the dictionaries.

export const HOME_KEY = "home_content";

export type AnnouncementBar = {
  enabled: boolean;
  titleFr: string;
  textFr: string;
  titleAr: string;
  textAr: string;
  href: string; // optional link on the whole bar, e.g. /catalogue
};

export type StoredHome = { fr?: unknown; ar?: unknown; bar?: Partial<AnnouncementBar> };

export const DEFAULT_BAR: AnnouncementBar = {
  enabled: true,
  titleFr: fr.bar.title,
  textFr: fr.bar.text,
  titleAr: ar.bar.title,
  textAr: ar.bar.text,
  href: "",
};

/** Edited values over the defaults: same shape as the defaults, wrong types ignored */
export function mergeContent<T>(def: T, over: unknown): T {
  if (typeof def === "string") return (typeof over === "string" ? over : def) as T;
  if (typeof def === "boolean") return (typeof over === "boolean" ? over : def) as T;
  if (Array.isArray(def)) {
    if (!Array.isArray(over)) return def;
    const template = def[0];
    return over
      .filter((o) => o !== null && o !== undefined)
      .map((o, i) => mergeContent(def[i] ?? template, o)) as T;
  }
  if (def && typeof def === "object") {
    const o = over && typeof over === "object" ? (over as Record<string, unknown>) : {};
    return Object.fromEntries(Object.entries(def).map(([k, v]) => [k, mergeContent(v, o[k])])) as T;
  }
  return def;
}

export function parseStoredHome(raw: string | null | undefined): StoredHome {
  try {
    const v: unknown = raw ? JSON.parse(raw) : {};
    return v && typeof v === "object" ? (v as StoredHome) : {};
  } catch {
    return {};
  }
}

export function resolveHome(stored: StoredHome) {
  return {
    fr: mergeContent<HomeContent>(homeContent.fr, stored.fr),
    ar: mergeContent<HomeContent>(homeContent.ar, stored.ar),
    bar: mergeContent<AnnouncementBar>(DEFAULT_BAR, stored.bar),
  };
}

async function load() {
  const row = await db.setting.findUnique({ where: { key: HOME_KEY } });
  return resolveHome(parseStoredHome(row?.value));
}

export async function getHome() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.settings);
  return load();
}

export async function getHomeContent(locale: Locale): Promise<HomeContent> {
  return (await getHome())[locale];
}

/** The top bar for one language, or null when switched off */
export async function getAnnouncement(locale: Locale) {
  const { bar } = await getHome();
  if (!bar.enabled) return null;
  const title = locale === "ar" ? bar.titleAr : bar.titleFr;
  const text = locale === "ar" ? bar.textAr : bar.textFr;
  if (!title && !text) return null;
  return { title, text, href: bar.href };
}

/** Uncached, for the admin form */
export async function readHome() {
  const row = await db.setting.findUnique({ where: { key: HOME_KEY } });
  return { stored: parseStoredHome(row?.value), ...resolveHome(parseStoredHome(row?.value)) };
}
