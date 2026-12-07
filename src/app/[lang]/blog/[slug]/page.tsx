import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getI18n } from "@/i18n/current";
import { getPost } from "@/lib/store";
import { href } from "@/lib/routes";
import { formatDate, localized } from "@/lib/utils";
import { RichText } from "@/components/store/rich-text";
import { ProductRail } from "@/components/store/product-card";
import { ArticleBlocks } from "@/components/store/page-blocks";
import { parseBlocks } from "@/lib/page-blocks";

export async function generateMetadata({ params }: PageProps<"/[lang]/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { locale } = await getI18n();
  const post = await getPost(slug);
  if (!post) return {};
  return {
    title: (locale === "fr" && post.metaTitle) || localized(post, "title", locale),
    description: (locale === "fr" && post.metaDescription) || localized(post, "excerpt", locale) || undefined,
    alternates: { canonical: href(locale, `/blog/${slug}`), languages: { "fr-MA": `/blog/${slug}`, "ar-MA": `/ar/blog/${slug}` } },
    openGraph: post.coverImage ? { images: [post.coverImage] } : undefined,
  };
}

export default function PostPage({ params }: PageProps<"/[lang]/blog/[slug]">) {
  return (
    <Suspense fallback={<div className="wrap section"><div className="h-96 animate-pulse rounded-3xl bg-white" /></div>}>
      <Post params={params} />
    </Suspense>
  );
}

async function Post({ params }: Pick<PageProps<"/[lang]/blog/[slug]">, "params">) {
  const { slug } = await params;
  const { locale, t } = await getI18n();
  const post = await getPost(slug);
  if (!post) notFound();
  return (
    <>
      <article className="article section wrap max-w-4xl">
        <Link href={href(locale, "/blog")} className="eyebrow">
          {post.category ? localized(post.category, "name", locale) : t.blog.eyebrow}
        </Link>
        <h1 className="mt-3">{localized(post, "title", locale)}</h1>
        {post.publishedAt && <p className="muted mt-3">{formatDate(post.publishedAt)}</p>}
        {post.coverImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.coverImage} alt="" className="cover" />
        )}
        <RichText text={localized(post, "content", locale)} locale={locale} className="mt-10 text-lg" />
        <ArticleBlocks blocks={parseBlocks(post.blocks)} locale={locale} t={t} />
      </article>
      {post.products.length > 0 && (
        <section className="section wrap">
          <div className="section-heading">
            <h2>{t.blog.relatedProducts}</h2>
          </div>
          <ProductRail products={post.products} locale={locale} t={t} />
        </section>
      )}
    </>
  );
}
