import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getI18n } from "@/i18n/current";
import { getLinkedProducts, getPost, getPostPreview, getPosts } from "@/lib/store";
import { getSiteSettings } from "@/lib/site-settings";
import { PostCard } from "@/components/store/post-card";
import { ReadingProgress } from "@/components/store/reading-progress";
import { can, getCurrentAdmin } from "@/lib/auth";
import { href } from "@/lib/routes";
import { formatDate, localized } from "@/lib/utils";
import { RichText, outline } from "@/components/store/rich-text";
import { ProductRail } from "@/components/store/product-card";
import { ArticleBlocks } from "@/components/store/page-blocks";
import { parseBlocks } from "@/lib/page-blocks";

/** "?apercu=1" shows the article whatever its status (draft, scheduled), to a signed-in admin only. */
async function loadPost(slug: string, searchParams: PageProps<"/[lang]/blog/[slug]">["searchParams"]) {
  const { apercu } = await searchParams;
  if (apercu) {
    const admin = await getCurrentAdmin();
    if (admin && can(admin.role, "blog")) return { post: await getPostPreview(slug), preview: true };
  }
  return { post: await getPost(slug), preview: false };
}

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { locale } = await getI18n();
  const { post, preview } = await loadPost(slug, searchParams);
  if (preview) return { title: `Aperçu : ${post ? localized(post, "title", locale) : slug}`, robots: { index: false, follow: false } };
  if (!post) return {};
  return {
    title: (locale === "fr" && post.metaTitle) || localized(post, "title", locale),
    description: (locale === "fr" && post.metaDescription) || localized(post, "excerpt", locale) || undefined,
    alternates: { canonical: href(locale, `/blog/${slug}`), languages: { "fr-MA": `/blog/${slug}`, "ar-MA": `/ar/blog/${slug}` } },
    openGraph: post.coverImage ? { images: [post.coverImage] } : undefined,
  };
}

export default function PostPage({ params, searchParams }: PageProps<"/[lang]/blog/[slug]">) {
  return (
    <Suspense fallback={<div className="wrap section"><div className="h-96 animate-pulse rounded-3xl bg-white" /></div>}>
      <Post params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Post({ params, searchParams }: PageProps<"/[lang]/blog/[slug]">) {
  const { slug } = await params;
  const { locale, t } = await getI18n();
  const { post, preview } = await loadPost(slug, searchParams);
  if (!post) notFound();
  const visible = post.status === "PUBLISHED" && !!post.publishedAt && post.publishedAt <= new Date();
  const content = localized(post, "content", locale);
  const excerpt = localized(post, "excerpt", locale);
  const toc = outline(content);
  const linked = [...new Set([...content.matchAll(/\]\(\/([a-z0-9-]+)\)/g)].map((m) => m[1]))];
  const [thumbRows, site, others] = await Promise.all([getLinkedProducts(linked), getSiteSettings(), getPosts(4)]);
  const thumbs = Object.fromEntries(thumbRows.map((p) => [p.slug, p.images[0]?.url ?? null]));
  const minutes = Math.max(1, Math.round(content.split(/\s+/).length / 200));
  const more = others.filter((o) => o.slug !== post.slug).slice(0, 3);
  const wa = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(localized(post, "title", locale))}`;
  return (
    <>
      {preview && (
        <div className="preview-bar" dir="ltr">
          <strong>Aperçu</strong>
          {visible ? " — cet article est publié." : post.status === "DRAFT" ? " — brouillon, invisible pour les visiteurs." : " — programmé, pas encore visible pour les visiteurs."}
          <Link href={`/admin/blog/${post.id}`}>Retour à l&apos;éditeur</Link>
        </div>
      )}
      <ReadingProgress target=".article-body" />
      <header className="article-hero wrap">
        <div className="article-hero-text">
          <Link href={href(locale, "/blog")} className="article-chip">
            {post.category ? localized(post.category, "name", locale) : t.blog.eyebrow}
          </Link>
          <h1>{localized(post, "title", locale)}</h1>
          {excerpt && <p className="article-lead">{excerpt}</p>}
          <p className="article-meta">
            <span className="article-author">
              <span className="article-avatar" aria-hidden="true">+</span>
              {t.blog.byTeam}
            </span>
            <span>{t.blog.readingTime.replace("{n}", String(minutes))}</span>
            {post.publishedAt && <span>{formatDate(post.publishedAt, false, locale)}</span>}
          </p>
          {/* Shown on every article, before the text: general information, not medical advice */}
          <p className="article-doctor" role="note">
            <strong>{t.blog.doctorTitle}</strong> {t.blog.doctorText}
          </p>
        </div>
        {post.coverImage && (
          <div className="article-hero-visual">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.coverImage} alt="" />
          </div>
        )}
      </header>

      <div className="article-layout wrap">
        <aside className="article-aside">
          {toc.length > 1 && (
            <nav className="article-toc" aria-label={t.blog.toc}>
              <p className="article-aside-title">{t.blog.toc}</p>
              <ol>
                {toc.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`}>{h.label}</a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <div className="article-promise">
            <p className="article-aside-title">{t.blog.promiseTitle}</p>
            <ul>
              {t.blog.promises.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <a className="button whatsapp-button" href={wa} target="_blank" rel="noreferrer">
              {t.blog.askButton}
            </a>
          </div>
        </aside>

        <article className="article article-body">
          {toc.length > 1 && (
            <details className="article-toc-mobile">
              <summary>{t.blog.toc}</summary>
              <ol>
                {toc.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`}>{h.label}</a>
                  </li>
                ))}
              </ol>
            </details>
          )}
          <RichText
            text={content}
            locale={locale}
            className="text-lg"
            article={{ thumbs, note: t.blog.note, alert: t.blog.alert }}
          />
          <ArticleBlocks blocks={parseBlocks(post.blocks)} locale={locale} t={t} />
        </article>
      </div>

      {post.products.length > 0 && (
        <section className="section wrap">
          <div className="section-heading">
            <h2>{t.blog.relatedProducts}</h2>
          </div>
          <ProductRail products={post.products} locale={locale} t={t} />
        </section>
      )}
      {more.length > 0 && (
        <section className="section wrap">
          <div className="section-heading">
            <h2>{t.blog.alsoRead}</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {more.map((p) => (
              <PostCard key={p.id} post={p} locale={locale} readMore={t.blog.readMore} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
