"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { PostStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { isUniqueError, optStr, str } from "@/lib/form";
import { imageFromForm, UploadError } from "@/lib/storage";
import { slugify } from "@/lib/utils";
import { TAGS } from "@/lib/cache-tags";
import type { ActionState } from "@/components/admin/action-form";
import { ARTICLE_BLOCKS, blockSchema } from "@/lib/page-blocks";

export async function savePost(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("blog");
  const id = str(fd, "id") || null;
  const titleFr = str(fd, "titleFr");
  const titleAr = str(fd, "titleAr");
  const contentFr = str(fd, "contentFr");
  const contentAr = str(fd, "contentAr");
  if (!titleFr || !titleAr) return { error: "Le titre (FR et AR) est obligatoire." };
  if (!contentFr || !contentAr) return { error: "Le contenu (FR et AR) est obligatoire." };

  let rawBlocks: unknown;
  try {
    rawBlocks = JSON.parse(str(fd, "blocks") || "[]");
  } catch {
    return { error: "Éléments de l'article illisibles, rechargez la page." };
  }
  const parsedBlocks = blockSchema.array().max(100).safeParse(rawBlocks);
  if (!parsedBlocks.success) return { error: "Un élément de l'article est invalide." };
  const blocks = parsedBlocks.data.filter((b) => ARTICLE_BLOCKS.includes(b.type));

  const status = str(fd, "status") as PostStatus;
  if (!Object.values(PostStatus).includes(status)) return { error: "Statut invalide." };

  const current = id ? await db.blogPost.findUnique({ where: { id }, select: { coverImage: true, publishedAt: true } }) : null;
  let coverImage: string | null;
  try {
    coverImage = await imageFromForm(fd, "coverImage", current?.coverImage ?? null);
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }

  const dateInput = str(fd, "publishedAt");
  const publishedAt = dateInput
    ? new Date(dateInput)
    : status === "PUBLISHED"
      ? (current?.publishedAt ?? new Date())
      : null;
  if (publishedAt && Number.isNaN(publishedAt.getTime())) return { error: "Date de publication invalide." };

  const productIds = fd.getAll("productIds").filter((v): v is string => typeof v === "string" && v !== "");
  const data = {
    titleFr,
    titleAr,
    slug: slugify(str(fd, "slug") || titleFr),
    excerptFr: optStr(fd, "excerptFr"),
    excerptAr: optStr(fd, "excerptAr"),
    contentFr,
    contentAr,
    blocks,
    coverImage,
    status,
    publishedAt,
    categoryId: optStr(fd, "categoryId"),
    metaTitle: optStr(fd, "metaTitle"),
    metaDescription: optStr(fd, "metaDescription"),
  };

  let postId: string;
  try {
    if (id) {
      await db.blogPost.update({ where: { id }, data: { ...data, products: { set: productIds.map((p) => ({ id: p })) } } });
      postId = id;
    } else {
      const created = await db.blogPost.create({
        data: { ...data, authorId: admin.id, products: { connect: productIds.map((p) => ({ id: p })) } },
      });
      postId = created.id;
    }
  } catch (e) {
    if (isUniqueError(e)) return { error: "Ce slug est déjà utilisé par un autre article." };
    throw e;
  }
  updateTag(TAGS.blog);
  await audit(admin, `Article ${id ? "modifié" : "créé"} : ${titleFr}`, `/admin/blog/${postId}`);
  redirect(`/admin/blog/${postId}?saved=1`);
}

export async function deletePost(fd: FormData) {
  const admin = await requireAdmin("blog");
  const p = await db.blogPost.delete({ where: { id: str(fd, "id") } });
  await audit(admin, `Article supprimé : ${p.titleFr}`);
  updateTag(TAGS.blog);
  redirect("/admin/blog");
}

export async function saveBlogCategory(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("blog");
  const id = str(fd, "id") || null;
  const nameFr = str(fd, "nameFr");
  const nameAr = str(fd, "nameAr");
  if (!nameFr || !nameAr) return { error: "Le nom (FR et AR) est obligatoire." };
  const data = { nameFr, nameAr, slug: slugify(str(fd, "slug") || nameFr) };
  try {
    if (id) await db.blogCategory.update({ where: { id }, data });
    else await db.blogCategory.create({ data });
  } catch (e) {
    if (isUniqueError(e)) return { error: "Ce slug est déjà utilisé." };
    throw e;
  }
  updateTag(TAGS.blog);
  await audit(admin, `Catégorie blog ${id ? "modifiée" : "créée"} : ${nameFr}`, "/admin/blog-categories");
  redirect("/admin/blog-categories");
}

export async function deleteBlogCategory(fd: FormData) {
  const admin = await requireAdmin("blog");
  const c = await db.blogCategory.delete({ where: { id: str(fd, "id") } });
  await audit(admin, `Catégorie blog supprimée : ${c.nameFr}`);
  updateTag(TAGS.blog);
  redirect("/admin/blog-categories");
}
