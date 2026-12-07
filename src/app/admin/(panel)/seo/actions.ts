"use server";

import { revalidatePath, updateTag } from "next/cache";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { SETTING_KEYS } from "@/lib/seo";
import { TAGS } from "@/lib/cache-tags";
import type { ActionState } from "@/components/admin/action-form";

async function setSetting(key: string, value: string | null) {
  if (value === null) await db.setting.deleteMany({ where: { key } });
  else await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
}

const raw = (fd: FormData, key: string) => String(fd.get(key) ?? "").replace(/\r\n/g, "\n");

export async function saveRobots(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("seo");
  if (fd.get("reset") === "1") {
    await setSetting(SETTING_KEYS.robots, null);
  } else {
    const value = raw(fd, "robots");
    if (value.length > 20000) return { error: "Le fichier est trop long." };
    await setSetting(SETTING_KEYS.robots, value);
  }
  updateTag(TAGS.settings);
  revalidatePath("/admin/seo");
  await audit(admin, fd.get("reset") === "1" ? "robots.txt réinitialisé" : "robots.txt modifié", "/admin/seo");
  return { success: fd.get("reset") === "1" ? "robots.txt réinitialisé." : "robots.txt enregistré." };
}

export async function saveSitemap(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("seo");
  const mode = fd.get("mode") === "custom" ? "custom" : "auto";
  const custom = raw(fd, "custom").trim();
  const extra = raw(fd, "extra");

  if (mode === "custom") {
    if (!custom) return { error: "Collez le contenu XML du sitemap personnalisé." };
    if (!custom.includes("<urlset") && !custom.includes("<sitemapindex")) {
      return { error: "Le sitemap doit contenir une balise <urlset> ou <sitemapindex>." };
    }
  }
  const badLine = extra.split("\n").map((l) => l.trim()).find((l) => l && !/^https?:\/\/\S+$/.test(l));
  if (badLine) return { error: `URL invalide : « ${badLine} » (une URL complète par ligne, commençant par https://).` };

  await setSetting(SETTING_KEYS.sitemapMode, mode);
  await setSetting(SETTING_KEYS.sitemapCustom, custom || null);
  await setSetting(SETTING_KEYS.sitemapExtra, extra.trim() || null);
  updateTag(TAGS.settings);
  revalidatePath("/admin/seo");
  await audit(admin, "Sitemap modifié", "/admin/seo");
  return { success: "Sitemap enregistré." };
}
