import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { getPosts } from "@/lib/store";
import { href } from "@/lib/routes";
import { localized } from "@/lib/utils";

type Post = Awaited<ReturnType<typeof getPosts>>[number];

export function PostCard({ post, locale, readMore }: { post: Post; locale: Locale; readMore: string }) {
  const excerpt = localized(post, "excerpt", locale);
  return (
    <Link href={href(locale, `/blog/${post.slug}`)} className="post-card group">
      <div className="cover">
        {post.coverImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.coverImage} alt="" loading="lazy" />
        )}
      </div>
      <div className="body">
        {post.category && <span className="eyebrow">{localized(post.category, "name", locale)}</span>}
        <h3 className="group-hover:underline">{localized(post, "title", locale)}</h3>
        {excerpt && <p className="muted line-clamp-3">{excerpt}</p>}
        <span className="text-link w-fit">{readMore} ↗</span>
      </div>
    </Link>
  );
}
