"use client";

import { useState } from "react";
import { Icon } from "./icons";

type Field = { key: string; label: string; textarea?: boolean };

/**
 * Editable list of items (FAQ questions, bullet points…). Inputs are named
 * `${name}.${index}` or `${name}.${index}.${key}`, renumbered after each change.
 */
export function RepeatList({
  name,
  fields,
  initial,
  dir,
  addLabel = "Ajouter",
  max = 30,
}: {
  name: string;
  fields: Field[];
  initial: Record<string, string>[];
  dir?: "rtl" | "ltr";
  addLabel?: string;
  max?: number;
}) {
  const [items, setItems] = useState(() => initial.map((v, i) => ({ id: i, v })));
  const [next, setNext] = useState(initial.length);
  const move = (i: number, d: number) =>
    setItems((list) => {
      const j = i + d;
      if (j < 0 || j >= list.length) return list;
      const copy = [...list];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });

  return (
    <div className="space-y-3">
      {/* An emptied list must stay empty (not fall back to the default items) */}
      {items.length === 0 && <input type="hidden" name={`${name}.__empty`} value="1" />}
      {items.map((item, i) => (
        <div key={item.id} className="rounded-lg border border-slate-200 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">{i + 1}</span>
            <div className="flex gap-1">
              <button type="button" className="btn-secondary px-2 py-1" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Monter">
                <Icon name="up" />
              </button>
              <button type="button" className="btn-secondary px-2 py-1" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Descendre">
                <Icon name="down" />
              </button>
              <button type="button" className="btn-secondary px-2 py-1" onClick={() => setItems((l) => l.filter((x) => x.id !== item.id))} aria-label="Supprimer">
                <Icon name="trash" />
              </button>
            </div>
          </div>
          <div className="space-y-2">
            {fields.map((f) => {
              const fieldName = f.key ? `${name}.${i}.${f.key}` : `${name}.${i}`;
              const value = item.v[f.key] ?? "";
              return (
                <label key={f.key} className="block text-sm">
                  {f.label && <span className="mb-1 block text-slate-600">{f.label}</span>}
                  {f.textarea ? (
                    <textarea className="input" name={fieldName} defaultValue={value} rows={3} dir={dir} />
                  ) : (
                    <input className="input" name={fieldName} defaultValue={value} dir={dir} />
                  )}
                </label>
              );
            })}
          </div>
        </div>
      ))}
      {items.length < max && (
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setItems((l) => [...l, { id: next, v: {} }]);
            setNext((n) => n + 1);
          }}
        >
          <Icon name="plus" /> {addLabel}
        </button>
      )}
    </div>
  );
}
