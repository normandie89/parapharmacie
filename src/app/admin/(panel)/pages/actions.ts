"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { bool, isUniqueError, optStr, str } from "@/lib/form";
import { slugify } from "@/lib/utils";
import { checkRootSlug } from "@/lib/slugs";
import { recordSlugChange } from "@/lib/redirects";
import { hasFile, saveImage, UploadError } from "@/lib/storage";
import { blockSchema } from "@/lib/page-blocks";
import { TAGS } from "@/lib/cache-tags";
import type { ActionState } from "@/components/admin/action-form";

export async function savePage(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("blog");
  const id = str(fd, "id") || null;
  const titleFr = str(fd, "titleFr");
  const titleAr = str(fd, "titleAr");
  if (!titleFr || !titleAr) return { error: "Le titre (FR et AR) est obligatoire." };
  const slug = slugify(str(fd, "slug") || titleFr);
  if (!slug) return { error: "Slug invalide." };
  const slugError = await checkRootSlug(slug, { pageId: id });
  if (slugError) return { error: slugError };

  let raw: unknown;
  try {
    raw = JSON.parse(str(fd, "blocks") || "[]");
  } catch {
    return { error: "Contenu de la page illisible, rechargez la page." };
  }
  const parsed = blockSchema.array().max(100).safeParse(raw);
  if (!parsed.success) return { error: "Un bloc de la page est invalide." };

  const old = id ? await db.page.findUnique({ where: { id }, select: { slug: true } }) : null;
  const data = {
    titleFr,
    titleAr,
    slug,
    blocks: parsed.data,
    status: str(fd, "status") === "PUBLISHED" ? ("PUBLISHED" as const) : ("DRAFT" as const),
    showInFooter: bool(fd, "showInFooter"),
    metaTitle: optStr(fd, "metaTitle"),
    metaDescription: optStr(fd, "metaDescription"),
  };
  let pageId: string;
  try {
    if (id) {
      await db.page.update({ where: { id }, data });
      pageId = id;
    } else {
      pageId = (await db.page.create({ data })).id;
    }
  } catch (e) {
    if (isUniqueError(e)) return { error: "Ce slug est déjà utilisé." };
    throw e;
  }
  await recordSlugChange(old?.slug, slug);
  updateTag(TAGS.pages);
  await audit(admin, `Page ${id ? "modifiée" : "créée"} : ${titleFr}`, `/admin/pages/${pageId}`);
  redirect(`/admin/pages/${pageId}?saved=1`);
}

export async function deletePage(fd: FormData) {
  const admin = await requireAdmin("blog");
  const pg = await db.page.delete({ where: { id: str(fd, "id") } });
  await audit(admin, `Page supprimée : ${pg.titleFr}`);
  updateTag(TAGS.pages);
  redirect("/admin/pages");
}

/** Image upload from the block editor; returns the public URL. */
export async function uploadPageImage(fd: FormData): Promise<{ url?: string; error?: string }> {
  await requireAdmin("blog");
  const file = fd.get("file");
  if (!hasFile(file)) return { error: "Aucun fichier." };
  try {
    return { url: await saveImage(file) };
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }
}
