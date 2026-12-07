"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Rich text editor for long texts (collections, products, blog).
 * You write with buttons (title, bold, list, link); the text is saved in the simple format
 * the shop displays: "## " title, "- " list, **bold**, [text](/address), blank line = paragraph.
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
  return esc(text).replace(/\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g, (_m, label, href, bold) => {
    if (label) {
      const safe = safeLink(href.replace(/&amp;/g, "&"));
      return safe ? `<a href="${esc(safe)}">${label}</a>` : label;
    }
    return `<strong>${bold}</strong>`;
  });
}

/** Saved text -> HTML shown in the editor */
export function textToHtml(text: string) {
  const blocks = text.replace(/\r\n/g, "\n").split(/\n{2,}/);
  const out: string[] = [];
  for (const block of blocks) {
    const lines = block.split("\n").filter((l) => l.trim() !== "");
    if (lines.length === 0) continue;
    if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) {
      out.push(`<ul>${lines.map((l) => `<li>${inlineToHtml(l.replace(/^\s*[-*•]\s+/, ""))}</li>`).join("")}</ul>`);
    } else if (/^#{2,3}\s+/.test(lines[0])) {
      out.push(`<h2>${inlineToHtml(lines[0].replace(/^#{2,3}\s+/, ""))}</h2>`);
      if (lines.length > 1) out.push(`<p>${lines.slice(1).map(inlineToHtml).join("<br>")}</p>`);
    } else {
      out.push(`<p>${lines.map(inlineToHtml).join("<br>")}</p>`);
    }
  }
  return out.join("") || "<p><br></p>";
}

function inlineToText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return (node.textContent ?? "").replace(/ /g, " ");
  if (!(node instanceof HTMLElement)) return "";
  if (node.tagName === "BR") return "\n";
  const inner = Array.from(node.childNodes).map(inlineToText).join("");
  if (node.tagName === "STRONG" || node.tagName === "B") {
    const t = inner.trim();
    return t ? inner.replace(t, `**${t.replace(/\*/g, "")}**`) : inner;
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

/** Editor HTML -> saved text */
export function htmlToText(root: HTMLElement) {
  const blocks: string[] = [];
  let loose = ""; // text typed directly in the editor, outside any paragraph
  const flush = () => {
    const t = clean(loose);
    if (t) blocks.push(t);
    loose = "";
  };
  for (const node of Array.from(root.childNodes)) {
    const el = node instanceof HTMLElement ? node : null;
    if (!el || ["B", "STRONG", "A", "SPAN", "EM", "I", "U", "BR"].includes(el.tagName)) {
      loose += inlineToText(node);
      continue;
    }
    flush();
    if (/^H[1-6]$/.test(el.tagName)) {
      const t = clean(inlineToText(el)).replace(/\n/g, " ");
      if (t) blocks.push(`## ${t}`);
    } else if (el.tagName === "UL" || el.tagName === "OL") {
      const items = Array.from(el.children)
        .map((li) => clean(inlineToText(li)).replace(/\n/g, " "))
        .filter(Boolean)
        .map((t) => `- ${t}`);
      if (items.length) blocks.push(items.join("\n"));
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
  const [active, setActive] = useState({ bold: false, block: "" });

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
      setActive({
        bold: document.queryCommandState("bold"),
        block: String(document.queryCommandValue("formatBlock")).toLowerCase(),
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

  const buttons: { label: string; title: string; on: boolean; action: () => void }[] = [
    { label: "Paragraphe", title: "Texte normal", on: active.block === "p", action: () => run("formatBlock", "<p>") },
    { label: "Titre", title: "Sous-titre", on: /^h[1-6]$/.test(active.block), action: () => run("formatBlock", "<h2>") },
    { label: "Gras", title: "Mettre en gras", on: active.bold, action: () => run("bold") },
    { label: "Liste", title: "Liste à puces", on: false, action: () => run("insertUnorderedList") },
    { label: "Lien", title: "Ajouter un lien sur le texte sélectionné", on: false, action: link },
    { label: "Retirer le lien", title: "Retirer le lien", on: false, action: () => run("unlink") },
  ];

  return (
    <div className="overflow-hidden rounded-lg border border-neutral-300 bg-white focus-within:border-black">
      {name && <input type="hidden" name={name} value={value} />}
      <div className="flex flex-wrap items-center gap-1 border-b border-neutral-200 bg-neutral-50 px-2 py-1.5">
        {!source &&
          buttons.map((b) => (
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
                b.label === "Gras" && "font-bold",
              )}
            >
              {b.label}
            </button>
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
            // Paste as clean text (keeps paragraphs, titles "##" and lists "-"), never foreign HTML
            e.preventDefault();
            const text = e.clipboardData.getData("text/plain");
            document.execCommand("insertHTML", false, textToHtml(text));
            sync();
          }}
          style={{ minHeight: `${rows * 1.6}rem` }}
          className={cn(
            "max-h-[70vh] overflow-y-auto p-3 text-sm leading-relaxed outline-none",
            "[&_h2]:mb-1 [&_h2]:mt-3 [&_h2]:text-base [&_h2]:font-semibold [&_p]:my-2 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:ps-6",
            "[&_a]:underline [&_a]:underline-offset-2 [&_strong]:font-semibold",
          )}
        />
      )}
    </div>
  );
}
