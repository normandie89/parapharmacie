import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/action-form";
import { PostForm } from "../post-form";
import { deletePost } from "../actions";

export const metadata: Metadata = { title: "Modifier l'article" };

export default async function EditPostPage({ params, searchParams }: PageProps<"/admin/blog/[id]">) {
  await requireAdmin("blog");
  const { id } = await params;
  const { saved } = await searchParams;
  const [post, categories, products] = await Promise.all([
    db.blogPost.findUnique({ where: { id }, include: { products: { select: { id: true } } } }),
    db.blogCategory.findMany({ orderBy: { nameFr: "asc" }, select: { id: true, nameFr: true } }),
    db.product.findMany({ where: { status: "PUBLISHED" }, orderBy: { nameFr: "asc" }, select: { id: true, nameFr: true } }),
  ]);
  if (!post) notFound();
  return (
    <>
      <PageHeader
        back={{ href: "/admin/blog", label: "Articles" }}
        title={post.titleFr}
        actions={
          <>
            {post.status === "PUBLISHED" && post.publishedAt && post.publishedAt <= new Date() ? (
              <Link href={`/blog/${post.slug}`} target="_blank" className="btn-secondary">Voir sur le site ↗</Link>
            ) : (
              <>
                <Link href={`/blog/${post.slug}?apercu=1`} target="_blank" className="btn-secondary">Aperçu ↗</Link>
                <Link href={`/ar/blog/${post.slug}?apercu=1`} target="_blank" className="btn-secondary">Aperçu arabe ↗</Link>
              </>
            )}
            <ConfirmButton action={deletePost} hidden={{ id }} confirm="Supprimer cet article ?">
              Supprimer
            </ConfirmButton>
          </>
        }
      />
      {saved && (
        <div className="mb-4 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800">Article enregistré.</div>
      )}
      <PostForm key={post.updatedAt.toISOString()} post={post} categories={categories} products={products} />
    </>
  );
}
