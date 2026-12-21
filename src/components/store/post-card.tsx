import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { getPosts } from "@/lib/store";
import { href } from "@/lib/routes";
import { localized } from "@/lib/utils";

type Post = Awaited<ReturnType<typeof getPosts>>[number];

export function PostCard({
  post,
  locale,
  readMore,
  index,
  meta,
}: {
  post: Post;
  locale: Locale;
  readMore: string;
  index?: number; // number shown on the card (blog page)
  meta?: string; // e.g. "4 min de lecture"
}) {
  const excerpt = localized(post, "excerpt", locale);
  return (
    <Link href={href(locale, `/blog/${post.slug}`)} className="post-card group">
      <div className="cover">
        {index !== undefined && <span className="post-num">{String(index).padStart(2, "0")}</span>}
        {post.coverImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.coverImage} alt="" loading="lazy" />
        )}
      </div>
      <div className="body">
        <div className="post-card-top">
          {post.category && <span className="eyebrow">{localized(post.category, "name", locale)}</span>}
          {meta && <span className="post-card-meta">{meta}</span>}
        </div>
        <h3 className="group-hover:underline">{localized(post, "title", locale)}</h3>
        {excerpt && <p className="muted line-clamp-3">{excerpt}</p>}
        <span className="text-link w-fit">{readMore} ↗</span>
      </div>
    </Link>
  );
}
