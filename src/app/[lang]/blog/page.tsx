import type { Metadata } from "next";
import { getI18n } from "@/i18n/current";
import { getPosts } from "@/lib/store";
import { href } from "@/lib/routes";
import { PostCard } from "@/components/store/post-card";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return { title: t.blog.title, alternates: { canonical: href(locale, "/blog"), languages: { "fr-MA": "/blog", "ar-MA": "/ar/blog" } } };
}

export default async function BlogPage() {
  const { locale, t } = await getI18n();
  const posts = await getPosts();
  return (
    <section className="section wrap">
      <div className="section-heading">
        <div>
          <p className="eyebrow">{t.blog.eyebrow}</p>
          <h1 className="mt-2 text-[clamp(38px,6vw,76px)] font-extrabold leading-[.98]">{t.blog.title}</h1>
        </div>
      </div>
      {posts.length === 0 ? (
        <div className="empty-box">{t.blog.empty}</div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} locale={locale} readMore={t.blog.readMore} />
          ))}
        </div>
      )}
    </section>
  );
}
