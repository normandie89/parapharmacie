"use server";

import { revalidatePath, updateTag } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { bool, str } from "@/lib/form";
import { TAGS } from "@/lib/cache-tags";
import { audit } from "@/lib/audit";
import { HOME_KEY } from "@/lib/home-content";
import type { ActionState } from "@/components/admin/action-form";

type Tree = Record<string, unknown> | unknown[];

function setPath(root: Tree, parts: string[], value: string) {
  let node: Tree = root;
  parts.forEach((part, i) => {
    const last = i === parts.length - 1;
    const key: string | number = /^\d+$/.test(part) ? Number(part) : part;
    const holder = node as Record<string | number, unknown>;
    if (last) holder[key] = value;
    else {
      if (holder[key] === undefined) holder[key] = /^\d+$/.test(parts[i + 1]) ? [] : {};
      node = holder[key] as Tree;
    }
  });
}

const isEmptyItem = (x: unknown) =>
  !!x && typeof x === "object" && !Array.isArray(x) && Object.values(x).every((y) => y === "");

/** Removes holes and list items left completely empty (e.g. a FAQ question with no text) */
function clean(v: unknown): unknown {
  if (Array.isArray(v)) return v.filter((x) => x !== undefined && !isEmptyItem(x)).map(clean);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)]));
  return v;
}

/** Bullet lists: blank lines are dropped */
function dropBlankPoints(t: Tree) {
  const showcase = (t as { showcase?: { points?: unknown[] } }).showcase;
  if (showcase?.points) showcase.points = showcase.points.filter((p) => typeof p === "string" && p !== "");
}

function setList(root: Tree, parts: string[]) {
  let node = root as Record<string, unknown>;
  for (const [i, part] of parts.entries()) {
    if (i === parts.length - 1) node[part] = [];
    else node = (node[part] ??= {}) as Record<string, unknown>;
  }
}

const MAX = 3000;

export async function saveHome(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("home");
  const fr: Tree = {};
  const ar: Tree = {};
  for (const [name, raw] of fd.entries()) {
    if (typeof raw !== "string") continue;
    const m = name.match(/^(fr|ar|both):([a-zA-Z0-9._]+)$/);
    if (!m) continue;
    const value = raw.replace(/\r\n/g, "\n").trim().slice(0, MAX);
    const parts = m[2].replace(/\.__empty$/, "").split(".");
    if (m[2].endsWith(".__empty")) {
      // Emptied list: store [] so the default items don't come back
      const target = (m[1] === "ar" ? [ar] : m[1] === "fr" ? [fr] : [fr, ar]);
      for (const t of target) setList(t, parts);
      continue;
    }
    if (parts.length > 6 || parts.some((p) => /^\d+$/.test(p) && Number(p) > 50)) continue;
    if (parts[parts.length - 1] === "href" && value && !/^\/[^\s/\\][^\s]*$|^\/$/.test(value)) {
      return { error: `Lien invalide « ${value} » : utilisez une adresse du site qui commence par /, par exemple /catalogue.` };
    }
    if (m[1] !== "ar") setPath(fr, parts, value);
    if (m[1] !== "fr") setPath(ar, parts, value);
  }

  const barHref = str(fd, "bar.href");
  if (barHref && !/^\/[^\s]*$/.test(barHref)) return { error: "Le lien du bandeau doit commencer par /, par exemple /catalogue." };
  const bar = {
    enabled: bool(fd, "bar.enabled"),
    titleFr: str(fd, "bar.titleFr").slice(0, 120),
    textFr: str(fd, "bar.textFr").slice(0, 300),
    titleAr: str(fd, "bar.titleAr").slice(0, 120),
    textAr: str(fd, "bar.textAr").slice(0, 300),
    href: barHref,
  };

  dropBlankPoints(fr);
  dropBlankPoints(ar);
  const value = JSON.stringify({ fr: clean(fr), ar: clean(ar), bar });
  await db.setting.upsert({ where: { key: HOME_KEY }, update: { value }, create: { key: HOME_KEY, value } });
  updateTag(TAGS.settings);
  revalidatePath("/admin/home");
  await audit(admin, "Page d'accueil et bandeau modifiés", "/admin/home");
  return { success: "Page d'accueil enregistrée. Le site est à jour." };
}

export async function resetHome(_prev: ActionState): Promise<ActionState> {
  const admin = await requireAdmin("home");
  await db.setting.deleteMany({ where: { key: HOME_KEY } });
  updateTag(TAGS.settings);
  revalidatePath("/admin/home");
  await audit(admin, "Page d'accueil remise aux textes d'origine", "/admin/home");
  return { success: "Textes d'origine rétablis." };
}
