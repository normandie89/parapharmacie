"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { bool, int, isUniqueError, optStr, str } from "@/lib/form";
import { imageFromForm, UploadError } from "@/lib/storage";
import { checkRootSlug } from "@/lib/slugs";
import { recordSlugChange } from "@/lib/redirects";
import { isCollectionIcon } from "@/lib/collection-icons";
import { isEspace, type EspaceKey } from "@/lib/espaces";
import { slugify } from "@/lib/utils";
import { TAGS } from "@/lib/cache-tags";
import type { ActionState } from "@/components/admin/action-form";

export async function saveCollection(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("catalog");
  const id = str(fd, "id") || null;
  const nameFr = str(fd, "nameFr");
  const nameAr = str(fd, "nameAr");
  if (!nameFr || !nameAr) return { error: "Le nom (FR et AR) est obligatoire." };
  const slug = slugify(str(fd, "slug") || nameFr);
  if (!slug) return { error: "Slug invalide." };
  const slugError = await checkRootSlug(slug, { collectionId: id });
  if (slugError) return { error: slugError };
  const parentId = optStr(fd, "parentId");
  if (id && parentId === id) return { error: "Une collection ne peut pas être son propre parent." };

  const current = id ? await db.collection.findUnique({ where: { id }, select: { image: true, slug: true } }) : null;
  let image: string | null;
  try {
    image = await imageFromForm(fd, "image", current?.image ?? null);
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }

  const productIds = fd.getAll("productIds").filter((v): v is string => typeof v === "string" && v !== "");
  const data = {
    nameFr,
    nameAr,
    slug,
    parentId,
    image,
    descriptionFr: optStr(fd, "descriptionFr"),
    descriptionAr: optStr(fd, "descriptionAr"),
    contentFr: optStr(fd, "contentFr"),
    contentAr: optStr(fd, "contentAr"),
    icon: isCollectionIcon(str(fd, "icon")) ? str(fd, "icon") : null,
    sortOrder: int(fd, "sortOrder"),
    active: bool(fd, "active"),
    showOnHome: bool(fd, "showOnHome"),
    espace: isEspace(str(fd, "espace")) ? (str(fd, "espace") as EspaceKey) : "PATIENT",
    metaTitle: optStr(fd, "metaTitle"),
    metaDescription: optStr(fd, "metaDescription"),
  };
  let collectionId: string;
  try {
    if (id) {
      await db.collection.update({ where: { id }, data: { ...data, products: { set: productIds.map((p) => ({ id: p })) } } });
      collectionId = id;
    } else {
      const created = await db.collection.create({ data: { ...data, products: { connect: productIds.map((p) => ({ id: p })) } } });
      collectionId = created.id;
    }
  } catch (e) {
    if (isUniqueError(e)) return { error: "Ce slug est déjà utilisé." };
    throw e;
  }
  await recordSlugChange(current?.slug, slug);
  updateTag(TAGS.collections);
  updateTag(TAGS.products);
  await audit(admin, `Collection ${id ? "modifiée" : "créée"} : ${nameFr}`, `/admin/collections/${collectionId}`);
  redirect(`/admin/collections/${collectionId}?saved=1`);
}

export async function deleteCollection(fd: FormData) {
  const admin = await requireAdmin("catalog");
  const c = await db.collection.delete({ where: { id: str(fd, "id") } });
  await audit(admin, `Collection supprimée : ${c.nameFr}`);
  updateTag(TAGS.collections);
  updateTag(TAGS.products);
  redirect("/admin/collections");
}
