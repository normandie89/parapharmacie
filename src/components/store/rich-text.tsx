import Link from "next/link";
import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import { href } from "@/lib/routes";

/**
 * Renders plain text typed in the admin panel:
 *   "## Title" / "### Title" / "#### Title" -> h2 / h3 / h4
 *   "- item"          -> bullet list
 *   "1. item"         -> numbered list
 *   "> text"          -> quote
 *   blank line        -> new paragraph
 *   [text](/address)  -> link (site address, https://, mailto: or tel:)
 *   **text** / *text* -> bold / italic
 * No HTML is interpreted, so content can never inject scripts.
 */
/** Extra rendering for blog articles: anchors on h2 titles, product photos next to product links, callouts. */
export type ArticleOptions = {
  thumbs: Record<string, string | null>; // product slug -> photo
  note: string; // label of a "> quote" box
  alert: string; // label of a "> quote" box that mentions an emergency
};

const strip = (s: string) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*+/g, "").trim();

/** Anchor of an article title (letters of any script, digits and hyphens). */
export function headingId(title: string): string {
  return strip(title)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

/** The "## " titles of a text, for a table of contents. */
export function outline(text: string): { id: string; label: string }[] {
  return text
    .split(/\r?\n/)
    .filter((l) => /^##\s+/.test(l))
    .map((l) => ({ id: headingId(l.replace(/^##\s+/, "")), label: strip(l.replace(/^##\s+/, "")) }));
}

const productSlug = (line: string, thumbs: ArticleOptions["thumbs"]) => {
  for (const m of line.matchAll(/\]\(\/([a-z0-9-]+)\)/g)) if (m[1] in thumbs) return m[1];
  return null;
};
const EMERGENCY = /urgence|secours|imm[ée]diatement|الإسعاف|فوراً|مستعجلة/i;

export function RichText({
  text,
  className,
  locale = "fr",
  article,
}: {
  text: string;
  className?: string;
  locale?: Locale;
  article?: ArticleOptions;
}) {
  const blocks = text.replace(/\r\n/g, "\n").split(/\n{2,}/);
  const out: ReactNode[] = [];
  const md = (s: string) => <Inline text={s} locale={locale} />;
  blocks.forEach((block, i) => {
    const lines = block.split("\n").filter((l) => l.trim() !== "");
    if (lines.length === 0) return;
    const items = lines.map((l) => l.replace(/^\s*[-*•]\s+/, ""));
    if (article && lines.every((l) => /^\s*[-*•]\s+/.test(l)) && items.every((l) => productSlug(l, article.thumbs))) {
      out.push(
        <ul key={i} className="product-mentions">
          {items.map((l, j) => {
            const slug = productSlug(l, article.thumbs)!;
            const img = article.thumbs[slug];
            return (
              <li key={j}>
                <SmartLink url={`/${slug}`} locale={locale} className="thumb">
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img} alt="" loading="lazy" />
                  ) : null}
                </SmartLink>
                <span>{md(l)}</span>
              </li>
            );
          })}
        </ul>,
      );
    } else if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) {
      out.push(
        <ul key={i} className="list-disc space-y-1 ps-6">
          {lines.map((l, j) => (
            <li key={j}>{md(l.replace(/^\s*[-*•]\s+/, ""))}</li>
          ))}
        </ul>,
      );
    } else if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
      out.push(
        <ol key={i} className="list-decimal space-y-1 ps-6">
          {lines.map((l, j) => (
            <li key={j}>{md(l.replace(/^\s*\d+[.)]\s+/, ""))}</li>
          ))}
        </ol>,
      );
    } else if (article && lines.every((l) => /^\s*>/.test(l))) {
      const body = lines.map((l) => l.replace(/^\s*>\s?/, "")).join("\n");
      const alert = EMERGENCY.test(body);
      out.push(
        <aside key={i} className={`callout${alert ? " alert" : ""}`}>
          <span className="callout-icon" aria-hidden="true">{alert ? "!" : "i"}</span>
          <div>
            <strong className="callout-label">{alert ? article.alert : article.note}</strong>
            <p className="whitespace-pre-line">{md(body)}</p>
          </div>
        </aside>,
      );
    } else if (lines.every((l) => /^\s*>/.test(l))) {
      out.push(
        <blockquote key={i} className="whitespace-pre-line">
          {md(lines.map((l) => l.replace(/^\s*>\s?/, "")).join("\n"))}
        </blockquote>,
      );
    } else if (/^#{2,4}\s+/.test(lines[0])) {
      const level = Math.min(4, lines[0].match(/^#+/)![0].length);
      const H = `h${level}` as "h2" | "h3" | "h4";
      const size = level === 2 ? "pt-2 text-xl font-semibold" : level === 3 ? "pt-1 text-lg font-semibold" : "text-base font-semibold";
      out.push(
        <H key={`${i}h`} className={size} id={article && level === 2 ? headingId(lines[0].replace(/^#{2,4}\s+/, "")) : undefined}>
          {md(lines[0].replace(/^#{2,4}\s+/, ""))}
        </H>,
      );
      if (lines.length > 1) out.push(<p key={`${i}p`} className="whitespace-pre-line">{md(lines.slice(1).join("\n"))}</p>);
    } else {
      out.push(<p key={i} className="whitespace-pre-line">{md(lines.join("\n"))}</p>);
    }
  });
  return <div className={`rich-text space-y-4 leading-relaxed ${className ?? ""}`}>{out}</div>;
}

/** Turns a link typed in the admin into a safe href (localized for site addresses). */
export function safeHref(url: string, locale: Locale): { href: string; internal: boolean } | null {
  const u = url.trim();
  if (u.startsWith("/") && !u.startsWith("//")) return { href: href(locale, u), internal: true };
  if (u.startsWith("#")) return { href: u, internal: true };
  if (/^(https?:\/\/|mailto:|tel:)/i.test(u)) return { href: u, internal: false };
  return null;
}

export function SmartLink({ url, locale, className, children }: { url: string; locale: Locale; className?: string; children: ReactNode }) {
  const h = safeHref(url, locale);
  if (!h) return <>{children}</>;
  if (h.internal) return <Link href={h.href} className={className}>{children}</Link>;
  const web = h.href.startsWith("http");
  return (
    <a href={h.href} className={className} {...(web && { target: "_blank", rel: "noopener noreferrer" })}>
      {children}
    </a>
  );
}

export function Inline({ text, locale = "fr" }: { text: string; locale?: Locale }) {
  const parts: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*\s](?:[^*]*[^*\s])?)\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1]) {
      parts.push(
        <SmartLink key={m.index} url={m[2]} locale={locale} className="underline underline-offset-2">
          {m[1]}
        </SmartLink>,
      );
    } else if (m[3]) {
      parts.push(<strong key={m.index}>{m[3]}</strong>);
    } else {
      parts.push(<em key={m.index}>{m[4]}</em>);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}
