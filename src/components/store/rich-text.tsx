import type { ReactNode } from "react";

/**
 * Renders plain text typed in the admin panel:
 *   "## Title"  -> heading
 *   "- item"    -> bullet list
 *   blank line  -> new paragraph
 * No HTML is interpreted, so content can never inject scripts.
 */
export function RichText({ text, className }: { text: string; className?: string }) {
  const blocks = text.replace(/\r\n/g, "\n").split(/\n{2,}/);
  const out: ReactNode[] = [];
  blocks.forEach((block, i) => {
    const lines = block.split("\n").filter((l) => l.trim() !== "");
    if (lines.length === 0) return;
    if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) {
      out.push(
        <ul key={i} className="list-disc space-y-1 ps-6">
          {lines.map((l, j) => (
            <li key={j}>{l.replace(/^\s*[-*•]\s+/, "")}</li>
          ))}
        </ul>,
      );
    } else if (/^#{2,3}\s+/.test(lines[0])) {
      out.push(
        <h2 key={`${i}h`} className="pt-2 text-xl font-semibold text-slate-900">
          {lines[0].replace(/^#{2,3}\s+/, "")}
        </h2>,
      );
      if (lines.length > 1) out.push(<p key={`${i}p`} className="whitespace-pre-line">{lines.slice(1).join("\n")}</p>);
    } else {
      out.push(<p key={i} className="whitespace-pre-line">{lines.join("\n")}</p>);
    }
  });
  return <div className={`space-y-4 leading-relaxed text-slate-700 ${className ?? ""}`}>{out}</div>;
}
