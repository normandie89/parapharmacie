"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  BLOCK_LABELS,
  TABLE_MAX_COLS,
  TABLE_MAX_ROWS,
  emptyBlock,
  emptyCard,
  emptyFaq,
  type Block,
  type BlockType,
  type CardItem,
  type FaqItem,
  type TableBlock,
} from "@/lib/page-blocks";
import { previewHtml } from "@/app/admin/(panel)/pages/html-preview";
import { Icon } from "./icons";
import { RichTextEditor } from "./rich-text-editor";

type Upload = (fd: FormData) => Promise<{ url?: string; error?: string }>;
type Keyed = { key: number; block: Block };
type Patch = (changes: Partial<Block>) => void;

let nextKey = 1;
const keyed = (block: Block): Keyed => ({ key: nextKey++, block });

/** Visual editor for the blocks of a page or article. The result is posted as JSON in the "blocks" field. */
export function BlockEditor({
  initial,
  collections,
  upload,
  types = Object.keys(BLOCK_LABELS) as BlockType[],
  heading = "Contenu de la page",
  intro = "Empilez des blocs, réorganisez-les avec les flèches. Les textes se mettent en forme avec les boutons (titre, gras, liste, lien).",
  empty = "La page est vide. Ajoutez un premier bloc ci-dessous.",
}: {
  initial: Block[];
  collections: { slug: string; nameFr: string }[];
  upload: Upload;
  /** Block types that can be added (default: all) */
  types?: BlockType[];
  heading?: string;
  intro?: string;
  empty?: string;
}) {
  const [items, setItems] = useState<Keyed[]>(() => initial.map(keyed));
  const [open, setOpen] = useState<number | null>(null);

  const update = (key: number, changes: Partial<Block>) =>
    setItems((list) => list.map((it) => (it.key === key ? { ...it, block: { ...it.block, ...changes } as Block } : it)));
  const move = (index: number, dir: -1 | 1) =>
    setItems((list) => {
      const to = index + dir;
      if (to < 0 || to >= list.length) return list;
      const copy = [...list];
      [copy[index], copy[to]] = [copy[to], copy[index]];
      return copy;
    });
  const add = (type: BlockType) => {
    const item = keyed(emptyBlock(type));
    setItems((list) => [...list, item]);
    setOpen(item.key);
  };

  return (
    <section className="card p-5">
      <input type="hidden" name="blocks" value={JSON.stringify(items.map((i) => i.block))} />
      <h2 className="text-base font-semibold">{heading}</h2>
      <p className="mt-0.5 text-sm text-neutral-500">{intro}</p>

      <ol className="mt-4 space-y-3">
        {items.map((it, i) => {
          const isOpen = open === it.key;
          const title = "titleFr" in it.block ? it.block.titleFr : "";
          return (
            <li key={it.key} className="rounded-lg border border-neutral-300">
              <div className="flex items-center gap-2 px-3 py-2">
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : it.key)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-start"
                  aria-expanded={isOpen}
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded bg-black text-xs font-semibold text-white">
                    {i + 1}
                  </span>
                  <span className="text-sm font-medium">{BLOCK_LABELS[it.block.type].label}</span>
                  {title && <span className="truncate text-sm text-neutral-500">— {title}</span>}
                </button>
                <IconButton label="Monter" disabled={i === 0} onClick={() => move(i, -1)} icon="up" />
                <IconButton label="Descendre" disabled={i === items.length - 1} onClick={() => move(i, 1)} icon="down" />
                <IconButton
                  label="Supprimer le bloc"
                  icon="trash"
                  onClick={() => {
                    if (window.confirm("Supprimer ce bloc ?")) setItems((list) => list.filter((x) => x.key !== it.key));
                  }}
                />
              </div>
              {isOpen && (
                <div className="space-y-4 border-t border-neutral-200 p-4">
                  <BlockFields block={it.block} patch={(c) => update(it.key, c)} collections={collections} upload={upload} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {items.length === 0 && (
        <p className="mt-4 rounded-lg border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-neutral-500">
          {empty}
        </p>
      )}

      <div className="mt-5">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">Ajouter un bloc</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {types.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => add(type)}
              className="rounded-lg border border-neutral-300 px-3 py-2 text-start transition hover:border-black"
            >
              <span className="flex items-center gap-1.5 text-sm font-medium"><Icon name="plus" className="size-3.5" /> {BLOCK_LABELS[type].label}</span>
              <span className="block text-xs text-neutral-500">{BLOCK_LABELS[type].help}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function IconButton({ label, icon, onClick, disabled }: { label: string; icon: "up" | "down" | "trash"; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-8 items-center justify-center rounded-md border border-neutral-300 hover:border-black disabled:opacity-30"
    >
      <Icon name={icon} />
    </button>
  );
}

// ─────────── Fields ───────────

function Label({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <span className="mb-1 block text-sm font-medium text-neutral-700">
      {children}
      {hint && <span className="ms-1 font-normal text-neutral-400">{hint}</span>}
    </span>
  );
}

function Input({ label, value, onChange, dir, placeholder, hint }: { label: string; value: string; onChange: (v: string) => void; dir?: "rtl"; placeholder?: string; hint?: string }) {
  return (
    <label className="block">
      <Label hint={hint}>{label}</Label>
      <input className="input" value={value} dir={dir} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function Area({ label, value, onChange, dir, rows = 5 }: { label: string; value: string; onChange: (v: string) => void; dir?: "rtl"; rows?: number }) {
  return (
    <label className="block">
      <Label>{label}</Label>
      <textarea className="input" rows={rows} value={value} dir={dir} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

/** French + Arabic version of a field, side by side */
function Bi<T extends Record<string, unknown>>({
  label,
  field,
  value,
  patch,
  area,
  rows,
  rich,
}: {
  label: string;
  field: string;
  value: T;
  patch: (c: Record<string, string>) => void;
  area?: boolean;
  rows?: number;
  /** Text with formatting buttons (title, bold, list, link); French above Arabic */
  rich?: boolean;
}) {
  const fr = String(value[`${field}Fr`] ?? "");
  const ar = String(value[`${field}Ar`] ?? "");
  if (rich)
    return (
      <div className="space-y-3">
        <div>
          <Label>{label} (FR)</Label>
          <RichTextEditor value={fr} rows={rows} onChange={(v) => patch({ [`${field}Fr`]: v })} />
        </div>
        <div>
          <Label>{label} (AR)</Label>
          <RichTextEditor value={ar} rows={rows} dir="rtl" onChange={(v) => patch({ [`${field}Ar`]: v })} />
        </div>
      </div>
    );
  const C = area ? Area : Input;
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <C label={`${label} (FR)`} value={fr} rows={rows} onChange={(v) => patch({ [`${field}Fr`]: v })} />
      <C label={`${label} (AR)`} value={ar} rows={rows} dir="rtl" onChange={(v) => patch({ [`${field}Ar`]: v })} />
    </div>
  );
}

function LinkInput({ value, onChange, label = "Lien du bouton" }: { value: string; onChange: (v: string) => void; label?: string }) {
  return <Input label={label} value={value} onChange={onChange} placeholder="/catalogue, /tensiometres, https://…" hint="(vide = pas de bouton)" />;
}

function ImageInput({ value, onChange, upload }: { value: string; onChange: (v: string) => void; upload: Upload }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div>
      <Label>Image</Label>
      <div className="flex flex-wrap items-center gap-3">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="size-20 rounded-lg border object-cover" />
        ) : (
          <div className="flex size-20 items-center justify-center rounded-lg border border-dashed text-xs text-neutral-400">Aucune</div>
        )}
        <div className="flex flex-col gap-2">
          <input
            ref={input}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setBusy(true);
              setError(null);
              const fd = new FormData();
              fd.set("file", file);
              try {
                const res = await upload(fd);
                if (res.url) onChange(res.url);
                else setError(res.error ?? "Échec de l'envoi.");
              } catch {
                setError("Échec de l'envoi.");
              } finally {
                setBusy(false);
                e.target.value = "";
              }
            }}
          />
          <button type="button" className="btn-secondary px-3 py-1.5 text-xs" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? "Envoi…" : value ? "Remplacer" : "Choisir une image"}
          </button>
          {value && (
            <button type="button" className="text-start text-xs underline" onClick={() => onChange("")}>
              Retirer l&apos;image
            </button>
          )}
        </div>
      </div>
      {error && <p className="mt-1 text-xs font-medium">{error}</p>}
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inline-flex items-center gap-2 text-sm">
      <input type="checkbox" className="size-4" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

// ─────────── One form per block type ───────────

function BlockFields({
  block,
  patch,
  collections,
  upload,
}: {
  block: Block;
  patch: Patch;
  collections: { slug: string; nameFr: string }[];
  upload: Upload;
}) {
  const p = patch as (c: Record<string, unknown>) => void;
  switch (block.type) {
    case "hero":
      return (
        <>
          <Bi label="Titre" field="title" value={block} patch={p} />
          <Bi label="Texte" field="text" value={block} patch={p} area rows={3} />
          <ImageInput value={block.image} onChange={(image) => p({ image })} upload={upload} />
          <Bi label="Texte du bouton" field="cta" value={block} patch={p} />
          <LinkInput value={block.ctaHref} onChange={(ctaHref) => p({ ctaHref })} />
        </>
      );
    case "text":
      return (
        <>
          <Bi label="Titre" field="title" value={block} patch={p} />
          <Bi label="Texte" field="body" value={block} patch={p} rich rows={8} />
        </>
      );
    case "image":
      return (
        <>
          <ImageInput value={block.image} onChange={(image) => p({ image })} upload={upload} />
          <Bi label="Légende" field="caption" value={block} patch={p} />
          <Toggle label="Pleine largeur" checked={block.wide} onChange={(wide) => p({ wide })} />
        </>
      );
    case "imageText":
      return (
        <>
          <ImageInput value={block.image} onChange={(image) => p({ image })} upload={upload} />
          <Toggle label="Image à droite" checked={block.imageRight} onChange={(imageRight) => p({ imageRight })} />
          <Bi label="Titre" field="title" value={block} patch={p} />
          <Bi label="Texte" field="body" value={block} patch={p} rich rows={6} />
          <Bi label="Texte du bouton" field="cta" value={block} patch={p} />
          <LinkInput value={block.ctaHref} onChange={(ctaHref) => p({ ctaHref })} />
        </>
      );
    case "cards":
      return (
        <>
          <Bi label="Titre de la section" field="title" value={block} patch={p} />
          <ItemsEditor<CardItem>
            items={block.items}
            onChange={(items) => p({ items })}
            create={emptyCard}
            name="carte"
            render={(item, set) => (
              <>
                <ImageInput value={item.image} onChange={(image) => set({ image })} upload={upload} />
                <Bi label="Titre" field="title" value={item} patch={set} />
                <Bi label="Texte" field="text" value={item} patch={set} area rows={3} />
                <LinkInput label="Lien" value={item.href} onChange={(href) => set({ href })} />
              </>
            )}
          />
        </>
      );
    case "products":
      return (
        <>
          <Bi label="Titre" field="title" value={block} patch={p} />
          <div className="grid gap-3 md:grid-cols-2">
            <label className="block">
              <Label>Produits affichés</Label>
              <select className="input" value={block.source} onChange={(e) => p({ source: e.target.value })}>
                <option value="featured">Produits « à la une »</option>
                <option value="collection">Une collection</option>
                <option value="manual">Liste choisie</option>
              </select>
            </label>
            <label className="block">
              <Label>Nombre maximum</Label>
              <input className="input" type="number" min={1} max={24} value={block.limit} onChange={(e) => p({ limit: Math.min(24, Math.max(1, Number(e.target.value) || 1)) })} />
            </label>
          </div>
          {block.source === "collection" && (
            <label className="block">
              <Label>Collection</Label>
              <select className="input" value={block.collection} onChange={(e) => p({ collection: e.target.value })}>
                <option value="">Choisir…</option>
                {collections.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.nameFr}</option>
                ))}
              </select>
            </label>
          )}
          {block.source === "manual" && (
            <Input
              label="Slugs des produits"
              hint="(séparés par des virgules, dans l'ordre)"
              value={block.products}
              onChange={(products) => p({ products })}
              placeholder="tensiometre-omron-m3, ceinture-lombaire-renforcee"
            />
          )}
        </>
      );
    case "faq":
      return (
        <>
          <Bi label="Titre" field="title" value={block} patch={p} />
          <ItemsEditor<FaqItem>
            items={block.items}
            onChange={(items) => p({ items })}
            create={emptyFaq}
            name="question"
            render={(item, set) => (
              <>
                <Bi label="Question" field="q" value={item} patch={set} />
                <Bi label="Réponse" field="a" value={item} patch={set} rich rows={3} />
              </>
            )}
          />
        </>
      );
    case "cta":
      return (
        <>
          <Bi label="Titre" field="title" value={block} patch={p} />
          <Bi label="Texte" field="text" value={block} patch={p} area rows={3} />
          <Bi label="Texte du bouton" field="label" value={block} patch={p} />
          <LinkInput value={block.href} onChange={(href) => p({ href })} />
        </>
      );
    case "contact":
      return (
        <>
          <Bi label="Titre" field="title" value={block} patch={p} />
          <Bi label="Texte" field="text" value={block} patch={p} area rows={3} />
        </>
      );
    case "pageLinks":
      return (
        <>
          <Bi label="Titre" field="title" value={block} patch={p} />
          <Bi label="Texte" field="text" value={block} patch={p} area rows={2} />
          <Input
            label="Début de l'adresse des pages"
            hint="ex : materiel-medical- (seules les pages publiées apparaissent)"
            value={block.prefix}
            onChange={(prefix) => p({ prefix: prefix.replace(/^\/+/, "") })}
          />
        </>
      );
    case "table":
      return (
        <>
          <Bi label="Titre" field="title" value={block} patch={p} />
          <TableEditor block={block} patch={p} />
          <Bi label="Note sous le tableau" field="note" value={block} patch={p} />
        </>
      );
    case "html":
      return <HtmlEditor block={block} patch={p} />;
  }
}

// ─────────── Table ───────────

/** Spreadsheet-like grid. French and Arabic share the same rows and columns. */
function TableEditor({ block, patch }: { block: TableBlock; patch: (c: Record<string, unknown>) => void }) {
  const [lang, setLang] = useState<"Fr" | "Ar">("Fr");
  const fr = block.rowsFr;
  const cols = Math.max(1, ...fr.map((r) => r.length));
  // Arabic grid always has the French size (missing cells = empty)
  const ar = fr.map((r, i) => Array.from({ length: cols }, (_, j) => block.rowsAr[i]?.[j] ?? ""));
  const frFull = fr.map((r) => Array.from({ length: cols }, (_, j) => r[j] ?? ""));
  const grid = lang === "Fr" ? frFull : ar;

  const save = (nextFr: string[][], nextAr: string[][]) => patch({ rowsFr: nextFr, rowsAr: nextAr });
  const setCell = (i: number, j: number, v: string) => {
    const edit = (g: string[][]) => g.map((r, x) => (x === i ? r.map((c, y) => (y === j ? v : c)) : r));
    if (lang === "Fr") save(edit(frFull), ar);
    else save(frFull, edit(ar));
  };
  const addRow = (at: number) => {
    const ins = (g: string[][]) => [...g.slice(0, at), Array(cols).fill(""), ...g.slice(at)];
    save(ins(frFull), ins(ar));
  };
  const removeRow = (i: number) => save(frFull.filter((_, x) => x !== i), ar.filter((_, x) => x !== i));
  const moveRow = (i: number, dir: -1 | 1) => {
    const to = i + dir;
    if (to < 0 || to >= frFull.length) return;
    const swap = (g: string[][]) => {
      const c = [...g];
      [c[i], c[to]] = [c[to], c[i]];
      return c;
    };
    save(swap(frFull), swap(ar));
  };
  const addCol = () => save(frFull.map((r) => [...r, ""]), ar.map((r) => [...r, ""]));
  const removeCol = (j: number) => save(frFull.map((r) => r.filter((_, y) => y !== j)), ar.map((r) => r.filter((_, y) => y !== j)));

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <Label>Tableau</Label>
        <div className="flex overflow-hidden rounded-md border border-neutral-300 text-xs font-medium" role="tablist">
          {(["Fr", "Ar"] as const).map((l) => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={lang === l}
              onClick={() => setLang(l)}
              className={lang === l ? "bg-black px-3 py-1 text-white" : "bg-white px-3 py-1"}
            >
              {l === "Fr" ? "Français" : "Arabe"}
            </button>
          ))}
        </div>
        <Toggle label="Première ligne = titres des colonnes" checked={block.header} onChange={(header) => patch({ header })} />
      </div>
      {lang === "Ar" && <p className="mb-2 text-xs text-neutral-500">Une case arabe laissée vide affiche le texte français (pratique pour les chiffres).</p>}
      <div className="overflow-x-auto rounded-lg border border-neutral-300">
        <table className="w-full border-collapse text-sm" dir={lang === "Ar" ? "rtl" : undefined}>
          <thead>
            <tr className="bg-neutral-50">
              {Array.from({ length: cols }, (_, j) => (
                <th key={j} className="border-b border-neutral-300 px-1 py-1 text-xs font-normal text-neutral-500">
                  <span className="inline-flex items-center gap-1">
                    Col. {j + 1}
                    {cols > 1 && (
                      <button type="button" title="Supprimer la colonne" aria-label={`Supprimer la colonne ${j + 1}`} onClick={() => removeCol(j)} className="rounded px-1 hover:bg-neutral-200">
                        ×
                      </button>
                    )}
                  </span>
                </th>
              ))}
              <th className="w-28 border-b border-neutral-300" />
            </tr>
          </thead>
          <tbody>
            {grid.map((row, i) => (
              <tr key={i} className={block.header && i === 0 ? "bg-neutral-100" : undefined}>
                {row.map((c, j) => (
                  <td key={j} className="border-b border-e border-neutral-200 p-0">
                    <input
                      className={`w-full min-w-28 bg-transparent px-2 py-1.5 outline-none focus:bg-yellow-50 ${block.header && i === 0 ? "font-semibold" : ""}`}
                      value={c}
                      dir={lang === "Ar" ? "rtl" : undefined}
                      placeholder={lang === "Ar" ? frFull[i][j] : ""}
                      aria-label={`Ligne ${i + 1}, colonne ${j + 1}`}
                      onChange={(e) => setCell(i, j, e.target.value)}
                    />
                  </td>
                ))}
                <td className="border-b border-neutral-200 px-1">
                  <div className="flex justify-end gap-0.5">
                    <MiniButton label="Monter la ligne" onClick={() => moveRow(i, -1)} disabled={i === 0}>↑</MiniButton>
                    <MiniButton label="Descendre la ligne" onClick={() => moveRow(i, 1)} disabled={i === grid.length - 1}>↓</MiniButton>
                    <MiniButton label="Insérer une ligne dessous" onClick={() => addRow(i + 1)} disabled={grid.length >= TABLE_MAX_ROWS}>+</MiniButton>
                    <MiniButton label="Supprimer la ligne" onClick={() => removeRow(i)} disabled={grid.length <= 1}>×</MiniButton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className="btn-secondary px-3 py-1.5 text-xs" disabled={grid.length >= TABLE_MAX_ROWS} onClick={() => addRow(grid.length)}>
          <Icon name="plus" className="size-3.5" /> Ajouter une ligne
        </button>
        <button type="button" className="btn-secondary px-3 py-1.5 text-xs" disabled={cols >= TABLE_MAX_COLS} onClick={addCol}>
          <Icon name="plus" className="size-3.5" /> Ajouter une colonne
        </button>
      </div>
      <p className="mt-2 text-xs text-neutral-500">Dans une case : **texte** = gras, [texte](/adresse) = lien.</p>
    </div>
  );
}

function MiniButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-6 items-center justify-center rounded border border-neutral-300 text-xs hover:border-black disabled:opacity-30"
    >
      {children}
    </button>
  );
}

// ─────────── HTML ───────────

function HtmlEditor({ block, patch }: { block: Extract<Block, { type: "html" }>; patch: (c: Record<string, unknown>) => void }) {
  const [preview, setPreview] = useState<{ lang: "Fr" | "Ar"; html: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const show = async (lang: "Fr" | "Ar") => {
    setBusy(true);
    try {
      setPreview({ lang, html: await previewHtml(lang === "Fr" ? block.htmlFr : block.htmlAr || block.htmlFr) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <p className="text-sm text-neutral-500">
        Collez ou écrivez du code HTML. Pour la sécurité du site, les scripts et les formulaires sont retirés ; les vidéos
        YouTube / Vimeo et les cartes Google Maps (balise iframe) sont acceptées. Arabe vide = le code français est utilisé.
      </p>
      {(["Fr", "Ar"] as const).map((l) => (
        <label key={l} className="block">
          <Label>Code HTML ({l === "Fr" ? "FR" : "AR"})</Label>
          <textarea
            className="input font-mono text-xs"
            rows={10}
            spellCheck={false}
            dir="ltr"
            value={l === "Fr" ? block.htmlFr : block.htmlAr}
            onChange={(e) => patch({ [`html${l}`]: e.target.value })}
            placeholder={'<div class="encadre">\n  <p>Votre texte…</p>\n</div>'}
          />
        </label>
      ))}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary px-3 py-1.5 text-xs" disabled={busy} onClick={() => show("Fr")}>
          Aperçu (FR)
        </button>
        <button type="button" className="btn-secondary px-3 py-1.5 text-xs" disabled={busy} onClick={() => show("Ar")}>
          Aperçu (AR)
        </button>
        {preview && (
          <button type="button" className="text-xs underline" onClick={() => setPreview(null)}>
            Fermer l&apos;aperçu
          </button>
        )}
      </div>
      {preview && (
        <div className="rounded-lg border border-dashed border-neutral-400 p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">Aperçu ({preview.lang === "Fr" ? "FR" : "AR"}), tel qu&apos;affiché sur le site</p>
          {preview.html.trim() ? (
            <div className="html-block" dir={preview.lang === "Ar" ? "rtl" : undefined} dangerouslySetInnerHTML={{ __html: preview.html }} />
          ) : (
            <p className="text-sm text-neutral-500">Rien à afficher.</p>
          )}
        </div>
      )}
    </>
  );
}

function ItemsEditor<T extends Record<string, unknown>>({
  items,
  onChange,
  create,
  render,
  name,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  create: () => T;
  render: (item: T, set: (c: Partial<T>) => void) => ReactNode;
  name: string;
}) {
  const move = (i: number, dir: -1 | 1) => {
    const to = i + dir;
    if (to < 0 || to >= items.length) return;
    const copy = [...items];
    [copy[i], copy[to]] = [copy[to], copy[i]];
    onChange(copy);
  };
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={i} className="space-y-3 rounded-lg bg-neutral-50 p-3">
          <div className="flex items-center gap-2">
            <span className="flex-1 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              {name} {i + 1}
            </span>
            <IconButton label="Monter" icon="up" disabled={i === 0} onClick={() => move(i, -1)} />
            <IconButton label="Descendre" icon="down" disabled={i === items.length - 1} onClick={() => move(i, 1)} />
            <IconButton label="Supprimer" icon="trash" onClick={() => onChange(items.filter((_, j) => j !== i))} />
          </div>
          {render(item, (c) => onChange(items.map((x, j) => (j === i ? { ...x, ...c } : x))))}
        </div>
      ))}
      <button type="button" className="btn-secondary px-3 py-1.5 text-xs" onClick={() => onChange([...items, create()])}>
        <Icon name="plus" className="size-3.5" /> Ajouter une {name}
      </button>
    </div>
  );
}
