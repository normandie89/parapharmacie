"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  BLOCK_LABELS,
  emptyBlock,
  emptyCard,
  emptyFaq,
  type Block,
  type BlockType,
  type CardItem,
  type FaqItem,
} from "@/lib/page-blocks";
import { Icon } from "./icons";

type Upload = (fd: FormData) => Promise<{ url?: string; error?: string }>;
type Keyed = { key: number; block: Block };
type Patch = (changes: Partial<Block>) => void;

let nextKey = 1;
const keyed = (block: Block): Keyed => ({ key: nextKey++, block });

/** Visual editor for the blocks of a page. The result is posted as JSON in the "blocks" field. */
export function BlockEditor({
  initial,
  collections,
  upload,
}: {
  initial: Block[];
  collections: { slug: string; nameFr: string }[];
  upload: Upload;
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
      <h2 className="text-base font-semibold">Contenu de la page</h2>
      <p className="mt-0.5 text-sm text-neutral-500">
        Empilez des blocs, réorganisez-les avec les flèches. Dans les textes : une ligne vide = nouveau paragraphe,
        « ## » = sous-titre, « - » = liste, [texte](/adresse) = lien, **texte** = gras.
      </p>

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
          La page est vide. Ajoutez un premier bloc ci-dessous.
        </p>
      )}

      <div className="mt-5">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">Ajouter un bloc</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {(Object.keys(BLOCK_LABELS) as BlockType[]).map((type) => (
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
}: {
  label: string;
  field: string;
  value: T;
  patch: (c: Record<string, string>) => void;
  area?: boolean;
  rows?: number;
}) {
  const fr = String(value[`${field}Fr`] ?? "");
  const ar = String(value[`${field}Ar`] ?? "");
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
          <Bi label="Texte" field="body" value={block} patch={p} area rows={10} />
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
          <Bi label="Texte" field="body" value={block} patch={p} area rows={8} />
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
                <Bi label="Réponse" field="a" value={item} patch={set} area rows={3} />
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
  }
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
