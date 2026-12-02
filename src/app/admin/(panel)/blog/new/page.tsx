import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/ui";
import { PostForm } from "../post-form";

export const metadata: Metadata = { title: "Nouvel article" };

export default async function NewPostPage() {
  await requireAdmin("blog");
  const [categories, products] = await Promise.all([
    db.blogCategory.findMany({ orderBy: { nameFr: "asc" }, select: { id: true, nameFr: true } }),
    db.product.findMany({ where: { status: "PUBLISHED" }, orderBy: { nameFr: "asc" }, select: { id: true, nameFr: true } }),
  ]);
  return (
    <>
      <PageHeader back={{ href: "/admin/blog", label: "Articles" }} title="Nouvel article" />
      <PostForm categories={categories} products={products} />
    </>
  );
}
