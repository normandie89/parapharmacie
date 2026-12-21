import type { Metadata } from "next";
import { getI18n } from "@/i18n/current";
import { getPosts } from "@/lib/store";
import { getSiteSettings } from "@/lib/site-settings";
import { href } from "@/lib/routes";
import { formatDate, localized } from "@/lib/utils";
import { PostCard } from "@/components/store/post-card";
import { BlogSlider } from "@/components/store/blog-slider";
import { BlogFilter } from "@/components/store/blog-filter";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return {
    title: t.blog.title,
    description: t.blog.heroText,
    alternates: { canonical: href(locale, "/blog"), languages: { "fr-MA": "/blog", "ar-MA": "/ar/blog" } },
  };
}

export default async function BlogPage() {
  const { locale, t } = await getI18n();
  const [posts, site] = await Promise.all([getPosts(), getSiteSettings()]);
  const minutes = (p: (typeof posts)[number]) => (locale === "ar" ? p.minutesAr : p.minutesFr);

  const slides = posts.slice(0, 5).map((p) => ({
    href: href(locale, `/blog/${p.slug}`),
    title: localized(p, "title", locale),
    excerpt: localized(p, "excerpt", locale) ?? "",
    category: p.category ? localized(p.category, "name", locale) : t.blog.featured,
    meta: [t.blog.readingTime.replace("{n}", String(minutes(p))), p.publishedAt ? formatDate(p.publishedAt, false, locale) : ""]
      .filter(Boolean)
      .join(" · "),
    image: p.coverImage,
  }));

  // On a 3-column grid, widen the first (and if needed the last) card so no row has a hole
  const extra = (3 - (posts.length % 3)) % 3;
  const wide = (k: number) => (extra >= 1 && k === 0) || (extra === 2 && k === posts.length - 1 && k > 1);

  const categories = new Map<string, { slug: string; name: string; count: number }>();
  for (const p of posts) {
    if (!p.category) continue;
    const c = categories.get(p.category.slug) ?? { slug: p.category.slug, name: localized(p.category, "name", locale), count: 0 };
    c.count++;
    categories.set(p.category.slug, c);
  }

  return (
    <>
      <section className="blog-hero wrap">
        <div className="blog-hero-text">
          <p className="eyebrow">{t.blog.heroEyebrow}</p>
          <h1>{t.blog.heroTitle}</h1>
          <p>{t.blog.heroText}</p>
        </div>
        {slides.length > 0 && (
          <BlogSlider
            slides={slides}
            labels={{ read: t.blog.readMore, prev: t.blog.prev, next: t.blog.next, featured: t.blog.featured }}
          />
        )}
      </section>

      <section className="section wrap blog-list">
        <div className="section-heading">
          <h2>{t.blog.latest}</h2>
        </div>
        {posts.length === 0 ? (
          <div className="empty-box">{t.blog.empty}</div>
        ) : (
          <>
            {categories.size > 1 && (
              <BlogFilter categories={[...categories.values()]} allLabel={t.blog.all} countLabel={t.blog.count} total={posts.length} />
            )}
            <div className="blog-grid">
              {posts.map((p, k) => (
                <div key={p.id} data-cat={p.category?.slug ?? ""} className={wide(k) ? "is-wide" : undefined}>
                  <PostCard
                    post={p}
                    locale={locale}
                    readMore={t.blog.readMore}
                    index={k + 1}
                    meta={t.blog.readingTime.replace("{n}", String(minutes(p)))}
                  />
                </div>
              ))}
            </div>
          </>
        )}

        <aside className="blog-banner">
          <div>
            <h2>{t.blog.bannerTitle}</h2>
            <p>{t.blog.bannerText}</p>
          </div>
          <a
            className="button whatsapp-button"
            href={`https://wa.me/${site.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t.blog.askButton}
          </a>
        </aside>
      </section>
    </>
  );
}
