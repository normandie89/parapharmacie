"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { bool, isUniqueError, optStr, str } from "@/lib/form";
import { imageFromForm, UploadError } from "@/lib/storage";
import { slugify } from "@/lib/utils";
import { TAGS } from "@/lib/cache-tags";
import type { ActionState } from "@/components/admin/action-form";

export async function saveBrand(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin("catalog");
  const id = str(fd, "id") || null;
  const name = str(fd, "name");
  if (!name) return { error: "Le nom est obligatoire." };
  const slug = slugify(str(fd, "slug") || name);

  const current = id ? await db.brand.findUnique({ where: { id }, select: { logo: true } }) : null;
  let logo: string | null;
  try {
    logo = await imageFromForm(fd, "logo", current?.logo ?? null);
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }

  const data = {
    name,
    slug,
    logo,
    descriptionFr: optStr(fd, "descriptionFr"),
    descriptionAr: optStr(fd, "descriptionAr"),
    featured: bool(fd, "featured"),
    active: bool(fd, "active"),
  };
  try {
    if (id) await db.brand.update({ where: { id }, data });
    else await db.brand.create({ data });
  } catch (e) {
    if (isUniqueError(e)) return { error: "Ce slug est déjà utilisé." };
    throw e;
  }
  updateTag(TAGS.brands);
  updateTag(TAGS.products);
  await audit(admin, `Marque ${id ? "modifiée" : "créée"} : ${name}`, "/admin/brands");
  redirect("/admin/brands");
}

export async function deleteBrand(fd: FormData) {
  const admin = await requireAdmin("catalog");
  const b = await db.brand.delete({ where: { id: str(fd, "id") } });
  await audit(admin, `Marque supprimée : ${b.name}`);
  updateTag(TAGS.brands);
  updateTag(TAGS.products);
  redirect("/admin/brands");
}
