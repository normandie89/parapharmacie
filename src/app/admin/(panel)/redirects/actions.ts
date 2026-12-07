"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { bool, isUniqueError, optStr, str } from "@/lib/form";
import { invalidateRedirects, isWildcard, normalizePath } from "@/lib/redirects";
import type { ActionState } from "@/components/admin/action-form";

function cleanTarget(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  if (/^https?:\/\/\S+$/i.test(v)) return v;
  return normalizePath(v);
}

async function validate(from: string, to: string, ownId: string | null): Promise<string | null> {
  if (from === "/") return "Impossible de rediriger la page d'accueil.";
  if (from.startsWith("/admin") || from.startsWith("/_next") || from.startsWith("/uploads")) {
    return "Cette adresse ne peut pas être redirigée.";
  }
  if (from === to) return "L'ancienne et la nouvelle adresse sont identiques.";
  if (isWildcard(from) && from === "/*") return "Une redirection « /* » enverrait tout le site ailleurs.";
  if (to.includes("*") && !isWildcard(from)) return "« * » dans la nouvelle adresse n'est possible que si l'ancienne se termine par /*.";
  // Avoid loops: A -> B while B -> A
  const back = await db.redirect.findUnique({ where: { fromPath: to } });
  if (back && back.id !== ownId && normalizePath(back.toPath) === from) {
    return `Boucle détectée : ${to} redirige déjà vers ${from}.`;
  }
  return null;
}

export async function saveRedirect(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("seo");
  const id = str(fd, "id") || null;
  const fromPath = normalizePath(str(fd, "fromPath"));
  const toPath = cleanTarget(str(fd, "toPath"));
  if (!str(fd, "fromPath") || !toPath) return { error: "Renseignez l'ancienne et la nouvelle adresse." };
  const error = await validate(fromPath, toPath, id);
  if (error) return { error };

  const data = {
    fromPath,
    toPath,
    permanent: str(fd, "type") !== "302",
    active: id ? bool(fd, "active") : true,
    note: optStr(fd, "note"),
  };
  try {
    if (id) await db.redirect.update({ where: { id }, data });
    else await db.redirect.create({ data });
  } catch (e) {
    if (isUniqueError(e)) return { error: `Une redirection existe déjà pour ${fromPath}.` };
    throw e;
  }
  invalidateRedirects();
  await audit(admin, `Redirection ${id ? "modifiée" : "ajoutée"} : ${fromPath} → ${toPath}`, "/admin/redirects");
  if (id) redirect("/admin/redirects");
  revalidatePath("/admin/redirects");
  return { success: `Redirection ${fromPath} → ${toPath} ajoutée.` };
}

/** Bulk import: one "old,new" pair per line (comma, semicolon or tab) */
export async function importRedirects(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("seo");
  const lines = str(fd, "lines").split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return { error: "Collez au moins une ligne." };
  if (lines.length > 2000) return { error: "2000 lignes maximum par import." };
  const permanent = str(fd, "type") !== "302";

  let created = 0;
  let updated = 0;
  const errors: string[] = [];
  for (const [i, line] of lines.entries()) {
    const [a, b] = line.split(/[,;\t]/).map((s) => s?.trim() ?? "");
    const from = a ? normalizePath(a) : "";
    const to = b ? cleanTarget(b) : null;
    if (!from || !to) {
      errors.push(`Ligne ${i + 1} : format attendu « ancienne,nouvelle »`);
      continue;
    }
    const err = await validate(from, to, null);
    if (err) {
      errors.push(`Ligne ${i + 1} : ${err}`);
      continue;
    }
    const existing = await db.redirect.findUnique({ where: { fromPath: from } });
    await db.redirect.upsert({
      where: { fromPath: from },
      update: { toPath: to, permanent, active: true },
      create: { fromPath: from, toPath: to, permanent, note: "Import" },
    });
    if (existing) updated++;
    else created++;
  }
  invalidateRedirects();
  revalidatePath("/admin/redirects");
  const summary = `${created} créée(s), ${updated} mise(s) à jour.`;
  await audit(admin, `Import de redirections : ${summary}`, "/admin/redirects");
  if (errors.length) return { error: `${summary} ${errors.length} ligne(s) ignorée(s) : ${errors.slice(0, 5).join(" · ")}` };
  return { success: summary };
}

export async function deleteRedirect(fd: FormData) {
  const admin = await requireAdmin("seo");
  const r = await db.redirect.delete({ where: { id: str(fd, "id") } });
  await audit(admin, `Redirection supprimée : ${r.fromPath}`);
  invalidateRedirects();
  redirect("/admin/redirects");
}
