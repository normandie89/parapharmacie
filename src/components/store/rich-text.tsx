import Link from "next/link";
import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import { href } from "@/lib/routes";

/**
 * Renders plain text typed in the admin panel:
 *   "## Title"        -> heading
 *   "- item"          -> bullet list
 *   blank line        -> new paragraph
 *   [text](/address)  -> link (site address, https://, mailto: or tel:)
 *   **text**          -> bold
 * No HTML is interpreted, so content can never inject scripts.
 */
export function RichText({ text, className, locale = "fr" }: { text: string; className?: string; locale?: Locale }) {
  const blocks = text.replace(/\r\n/g, "\n").split(/\n{2,}/);
  const out: ReactNode[] = [];
  const md = (s: string) => <Inline text={s} locale={locale} />;
  blocks.forEach((block, i) => {
    const lines = block.split("\n").filter((l) => l.trim() !== "");
    if (lines.length === 0) return;
    if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) {
      out.push(
        <ul key={i} className="list-disc space-y-1 ps-6">
          {lines.map((l, j) => (
            <li key={j}>{md(l.replace(/^\s*[-*•]\s+/, ""))}</li>
          ))}
        </ul>,
      );
    } else if (/^#{2,3}\s+/.test(lines[0])) {
      out.push(
        <h2 key={`${i}h`} className="pt-2 text-xl font-semibold">
          {md(lines[0].replace(/^#{2,3}\s+/, ""))}
        </h2>,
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
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;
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
    } else {
      parts.push(<strong key={m.index}>{m[3]}</strong>);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}
