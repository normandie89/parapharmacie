"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Rich text editor for long texts (collections, products, blog, page blocks).
 * You write with buttons (H2/H3/H4, bold, italic, lists, quote, link); the text is saved in the simple
 * format the shop displays: "## " / "### " / "#### " headings, "- " list, "1. " numbered list,
 * "> " quote, **bold**, *italic*, [text](/address), blank line = paragraph.
 * The shop never interprets HTML, so nothing typed here can inject code into the site.
 */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Same rule as the shop: site addresses, https://, mailto: and tel: only */
function safeLink(url: string) {
  const u = url.trim();
  if (u.startsWith("/") && !u.startsWith("//")) return u;
  if (u.startsWith("#") || /^(https?:\/\/|mailto:|tel:)/i.test(u)) return u;
  return null;
}

function inlineToHtml(text: string) {
  return esc(text).replace(
    /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*\s](?:[^*]*[^*\s])?)\*/g,
    (_m, label, href, bold, italic) => {
      if (label) {
        const safe = safeLink(href.replace(/&amp;/g, "&"));
        return safe ? `<a href="${esc(safe)}">${label}</a>` : label;
      }
      return bold ? `<strong>${bold}</strong>` : `<em>${italic}</em>`;
    },
  );
}

/** Saved text -> HTML shown in the editor */
export function textToHtml(text: string) {
  const blocks = text.replace(/\r\n/g, "\n").split(/\n{2,}/);
  const out: string[] = [];
  const items = (lines: string[], marker: RegExp) => lines.map((l) => `<li>${inlineToHtml(l.replace(marker, ""))}</li>`).join("");
  for (const block of blocks) {
    const lines = block.split("\n").filter((l) => l.trim() !== "");
    if (lines.length === 0) continue;
    if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) {
      out.push(`<ul>${items(lines, /^\s*[-*•]\s+/)}</ul>`);
    } else if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
      out.push(`<ol>${items(lines, /^\s*\d+[.)]\s+/)}</ol>`);
    } else if (lines.every((l) => /^\s*>/.test(l))) {
      out.push(`<blockquote><p>${lines.map((l) => inlineToHtml(l.replace(/^\s*>\s?/, ""))).join("<br>")}</p></blockquote>`);
    } else if (/^#{2,4}\s+/.test(lines[0])) {
      const level = Math.min(4, lines[0].match(/^#+/)![0].length);
      out.push(`<h${level}>${inlineToHtml(lines[0].replace(/^#{2,4}\s+/, ""))}</h${level}>`);
      if (lines.length > 1) out.push(`<p>${lines.slice(1).map(inlineToHtml).join("<br>")}</p>`);
    } else {
      out.push(`<p>${lines.map(inlineToHtml).join("<br>")}</p>`);
    }
  }
  return out.join("") || "<p><br></p>";
}

function inlineToText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return (node.textContent ?? "").replace(/ /g, " ");
  if (!(node instanceof HTMLElement) || SKIPPED_TAGS.has(node.tagName)) return "";
  if (node.tagName === "BR") return "\n";
  const inner = Array.from(node.childNodes).map(inlineToText).join("");
  if (node.tagName === "STRONG" || node.tagName === "B") {
    const t = inner.trim();
    return t ? inner.replace(t, `**${t.replace(/\*/g, "")}**`) : inner;
  }
  if (node.tagName === "EM" || node.tagName === "I") {
    const t = inner.trim();
    return t ? inner.replace(t, `*${t.replace(/\*/g, "")}*`) : inner;
  }
  if (node.tagName === "A") {
    const href = safeLink(node.getAttribute("href") ?? "");
    const label = inner.trim().replace(/[[\]]/g, "");
    return href && label ? `[${label}](${href.replace(/\s/g, "%20")})` : inner;
  }
  return inner;
}

const clean = (s: string) =>
  s
    .split("\n")
    .map((l) => l.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/^\n+|\n+$/g, "");

/** Never turned into text (pasted code, styles, media) */
const SKIPPED_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "IFRAME", "OBJECT", "EMBED", "SVG", "META", "LINK", "TITLE", "HEAD", "BUTTON", "SELECT", "TEXTAREA"]);

const BLOCK_TAGS = new Set(["P", "DIV", "H1", "H2", "H3", "H4", "H5", "H6", "UL", "OL", "BLOCKQUOTE", "TABLE", "SECTION", "ARTICLE", "PRE"]);

/**
 * Elements that wrap whole blocks are opened up: what Google Docs or Word put around a paste,
 * and the <p><ol>…</ol></p> the browser itself makes when a list or quote is started in a paragraph.
 */
function topBlocks(root: Element): Node[] {
  return Array.from(root.childNodes).flatMap((node) => {
    if (!(node instanceof HTMLElement) || SKIPPED_TAGS.has(node.tagName)) return node instanceof HTMLElement ? [] : [node];
    const hasBlocks = Array.from(node.children).some((c) => BLOCK_TAGS.has(c.tagName));
    if (hasBlocks && !["UL", "OL", "BLOCKQUOTE", "TABLE"].includes(node.tagName)) return topBlocks(node);
    return [node];
  });
}

/** Editor HTML -> saved text */
export function htmlToText(root: Element) {
  const blocks: string[] = [];
  let loose = ""; // text typed directly in the editor, outside any paragraph
  const flush = () => {
    const t = clean(loose);
    if (t) blocks.push(t);
    loose = "";
  };
  const oneLine = (el: Element) => clean(inlineToText(el)).replace(/\n/g, " ");
  for (const node of topBlocks(root)) {
    const el = node instanceof HTMLElement ? node : null;
    if (!el || !BLOCK_TAGS.has(el.tagName)) {
      loose += inlineToText(node);
      continue;
    }
    flush();
    const heading = /^H([1-6])$/.exec(el.tagName);
    if (heading) {
      const t = oneLine(el);
      const level = Math.min(4, Math.max(2, Number(heading[1])));
      if (t) blocks.push(`${"#".repeat(level)} ${t}`);
    } else if (el.tagName === "UL" || el.tagName === "OL") {
      const items = Array.from(el.children)
        .map(oneLine)
        .filter(Boolean)
        .map((t, i) => (el.tagName === "OL" ? `${i + 1}. ${t}` : `- ${t}`));
      if (items.length) blocks.push(items.join("\n"));
    } else if (el.tagName === "BLOCKQUOTE") {
      const t = clean(Array.from(el.childNodes).map((c) => (c instanceof HTMLElement && BLOCK_TAGS.has(c.tagName) ? `${inlineToText(c)}\n` : inlineToText(c))).join(""));
      if (t) blocks.push(t.split("\n").map((l) => `> ${l}`).join("\n"));
    } else {
      const t = clean(inlineToText(el));
      if (t) blocks.push(t);
    }
  }
  flush();
  return blocks.join("\n\n");
}

export function RichTextEditor({
  name,
  defaultValue = "",
  value: outside,
  onChange,
  dir,
  rows = 10,
}: {
  /** Name of the hidden form field (forms); leave empty when using value + onChange */
  name?: string;
  defaultValue?: string | null;
  /** Controlled use (block editor): the text, and the function called when it changes */
  value?: string;
  onChange?: (text: string) => void;
  dir?: "rtl" | "ltr";
  rows?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(outside ?? defaultValue ?? "");
  const [source, setSource] = useState(false); // "Texte brut" mode
  const emitted = useRef(value); // last text sent to the parent

  // Every change goes to the parent in the same event, so both stay in step while typing
  const update = (text: string) => {
    setValue(text);
    if (onChange && text !== emitted.current) {
      emitted.current = text;
      onChange(text);
    }
  };

  // The parent replaced the text itself (e.g. items reordered): show the new one
  useEffect(() => {
    if (outside === undefined || outside === emitted.current) return;
    emitted.current = outside;
    setValue(outside);
    if (!source && ref.current) ref.current.innerHTML = textToHtml(outside);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outside]);
  const [active, setActive] = useState({ bold: false, italic: false, ul: false, ol: false, block: "" });

  // Fill the editor once, and again when coming back from "Texte brut"
  useEffect(() => {
    if (!source && ref.current) ref.current.innerHTML = textToHtml(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  useEffect(() => {
    const onSelect = () => {
      const el = ref.current;
      const sel = document.getSelection();
      if (!el || !sel?.anchorNode || !el.contains(sel.anchorNode)) return;
      const block = String(document.queryCommandValue("formatBlock")).toLowerCase();
      setActive({
        bold: document.queryCommandState("bold") && !/^h[1-6]$/.test(block), // headings are bold already
        italic: document.queryCommandState("italic"),
        ul: document.queryCommandState("insertUnorderedList"),
        ol: document.queryCommandState("insertOrderedList"),
        block,
      });
    };
    document.addEventListener("selectionchange", onSelect);
    return () => document.removeEventListener("selectionchange", onSelect);
  }, []);

  const sync = () => {
    if (ref.current) update(htmlToText(ref.current));
  };
  const run = (command: string, arg?: string) => {
    ref.current?.focus();
    document.execCommand("defaultParagraphSeparator", false, "p");
    document.execCommand(command, false, arg);
    sync();
  };
  const link = () => {
    const url = window.prompt("Adresse du lien (ex : /contact, /tensiometres ou https://…)", "/");
    if (url === null) return;
    const safe = safeLink(url);
    if (!safe) return window.alert("Adresse non valide : commencez par « / », « https:// », « mailto: » ou « tel: ».");
    run("createLink", safe);
  };

  // Clicking the active heading / quote again turns it back into a normal paragraph
  const block = (tag: string) => run("formatBlock", active.block === tag ? "<p>" : `<${tag}>`);
  const groups: { label: string; title: string; on: boolean; action: () => void; className?: string }[][] = [
    [
      { label: "Paragraphe", title: "Texte normal (balise p)", on: active.block === "p" || active.block === "div", action: () => run("formatBlock", "<p>") },
      { label: "H2", title: "Titre de section (balise h2)", on: active.block === "h2" || active.block === "h1", action: () => block("h2") },
      { label: "H3", title: "Sous-titre (balise h3)", on: active.block === "h3", action: () => block("h3") },
      { label: "H4", title: "Petit titre (balise h4)", on: /^h[4-6]$/.test(active.block), action: () => block("h4") },
    ],
    [
      { label: "Gras", title: "Mettre en gras (Ctrl + B)", on: active.bold, action: () => run("bold"), className: "font-bold" },
      { label: "Italique", title: "Mettre en italique (Ctrl + I)", on: active.italic, action: () => run("italic"), className: "italic" },
    ],
    [
      { label: "• Liste", title: "Liste à puces", on: active.ul, action: () => run("insertUnorderedList") },
      { label: "1. Liste", title: "Liste numérotée", on: active.ol, action: () => run("insertOrderedList") },
      { label: "Citation", title: "Citation / encadré", on: active.block === "blockquote", action: () => block("blockquote") },
    ],
    [
      { label: "Lien", title: "Ajouter un lien sur le texte sélectionné", on: false, action: link },
      { label: "Retirer le lien", title: "Retirer le lien", on: false, action: () => run("unlink") },
    ],
  ];

  return (
    <div className="overflow-hidden rounded-lg border border-neutral-300 bg-white focus-within:border-black">
      {name && <input type="hidden" name={name} value={value} />}
      <div className="flex flex-wrap items-center gap-1 border-b border-neutral-200 bg-neutral-50 px-2 py-1.5">
        {!source &&
          groups.map((group, g) => (
            <div key={g} className={cn("flex flex-wrap gap-1", g > 0 && "border-s border-neutral-200 ps-1")}>
              {group.map((b) => (
                <button
                  key={b.label}
                  type="button"
                  title={b.title}
                  aria-pressed={b.on}
                  onMouseDown={(e) => e.preventDefault()} // keep the text selection
                  onClick={b.action}
                  className={cn(
                    "rounded border px-2 py-1 text-xs font-medium transition",
                    b.on ? "border-black bg-black text-white" : "border-neutral-300 bg-white text-neutral-800 hover:border-black",
                    b.className,
                  )}
                >
                  {b.label}
                </button>
              ))}
            </div>
          ))}
        <button
          type="button"
          onClick={() => setSource((s) => !s)}
          className="ms-auto rounded px-2 py-1 text-xs text-neutral-600 underline-offset-2 hover:underline"
        >
          {source ? "Revenir à l'éditeur" : "Texte brut"}
        </button>
      </div>
      {source ? (
        <textarea
          className="block w-full resize-y border-0 p-3 font-mono text-sm outline-none"
          rows={rows}
          dir={dir}
          value={value}
          onChange={(e) => update(e.target.value)}
        />
      ) : (
        <div
          ref={ref}
          contentEditable
          suppressContentEditableWarning
          dir={dir}
          role="textbox"
          aria-multiline="true"
          onInput={sync}
          onBlur={sync}
          onPaste={(e) => {
            // Paste as clean text: headings, lists, bold, italic and links from Word / Google Docs are kept,
            // everything else (styles, scripts, images) is dropped
            e.preventDefault();
            const html = e.clipboardData.getData("text/html");
            let text = "";
            if (html) {
              const doc = new DOMParser().parseFromString(html, "text/html"); // inert: nothing runs
              text = htmlToText(doc.body);
            }
            if (!text.trim()) text = e.clipboardData.getData("text/plain");
            document.execCommand("insertHTML", false, textToHtml(text));
            sync();
          }}
          style={{ minHeight: `${rows * 1.6}rem` }}
          className={cn(
            "max-h-[70vh] overflow-y-auto p-3 text-sm leading-relaxed outline-none",
            "[&_h2]:mb-1 [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mb-1 [&_h3]:mt-3 [&_h3]:text-lg [&_h3]:font-semibold",
            "[&_h4]:mb-1 [&_h4]:mt-3 [&_h4]:text-base [&_h4]:font-semibold [&_p]:my-2",
            "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:ps-6 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:ps-6",
            "[&_blockquote]:my-2 [&_blockquote]:border-s-4 [&_blockquote]:border-neutral-300 [&_blockquote]:ps-3 [&_blockquote]:text-neutral-600",
            "[&_a]:underline [&_a]:underline-offset-2 [&_strong]:font-semibold [&_em]:italic",
          )}
        />
      )}
    </div>
  );
}
