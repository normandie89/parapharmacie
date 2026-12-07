import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { RichTextEditor } from "./rich-text-editor";

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string };

export function TextField({ label, hint, className, ...props }: InputProps) {
  return (
    <Field label={label} hint={hint} className={className}>
      <input className="input" {...props} />
    </Field>
  );
}

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  hint?: string;
};

export function TextArea({ label, hint, className, rows = 4, ...props }: TextareaProps) {
  return (
    <Field label={label} hint={hint} className={className}>
      <textarea className="input" rows={rows} {...props} />
    </Field>
  );
}

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  hint?: string;
  options: { value: string; label: string }[];
  placeholder?: string;
};

export function SelectField({ label, hint, options, placeholder, className, ...props }: SelectProps) {
  return (
    <Field label={label} hint={hint} className={className}>
      <select className="input" {...props}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function Checkbox({
  label,
  name,
  defaultChecked,
  value,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
  value?: string;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-slate-700">
      <input
        type="checkbox"
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        className="size-4 rounded border-slate-300 accent-brand-600"
      />
      {label}
    </label>
  );
}

/** File input for one image, showing the current image with a "remove" option. */
export function ImageField({
  label,
  name,
  current,
  hint = "JPG, PNG, WEBP — 5 Mo max.",
}: {
  label: string;
  name: string;
  current?: string | null;
  hint?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      {current && (
        <div className="mb-2 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={current} alt="" className="size-16 rounded-lg border object-cover" />
          <Checkbox name={`${name}Remove`} label="Supprimer l'image" />
        </div>
      )}
      <input type="file" name={name} accept="image/*" className="input file:me-3 file:rounded file:border-0 file:bg-slate-100 file:px-3 file:py-1" />
    </Field>
  );
}

/** Two inputs side by side: French + Arabic */
/** Long text with a formatting toolbar (titles, bold, lists, links) */
export function RichTextField({
  label,
  name,
  defaultValue,
  dir,
  rows,
  hint,
  className,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  dir?: "rtl" | "ltr";
  rows?: number;
  hint?: string;
  className?: string;
}) {
  return (
    <Field label={label} hint={hint} className={className}>
      <RichTextEditor name={name} defaultValue={defaultValue} dir={dir} rows={rows} />
    </Field>
  );
}

export function BilingualField({
  label,
  name,
  defaults,
  required,
  textarea,
  rich,
  rows,
  hint,
}: {
  label: string;
  name: string;
  defaults?: { fr?: string | null; ar?: string | null };
  required?: boolean;
  textarea?: boolean;
  /** Formatting toolbar instead of a plain text box */
  rich?: boolean;
  rows?: number;
  hint?: string;
}) {
  const common = { required, hint };
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {rich ? (
        <>
          <RichTextField label={`${label} (FR)`} name={`${name}Fr`} defaultValue={defaults?.fr} rows={rows} hint={hint} />
          <RichTextField label={`${label} (AR)`} name={`${name}Ar`} defaultValue={defaults?.ar} rows={rows} dir="rtl" hint={hint} />
        </>
      ) : textarea ? (
        <>
          <TextArea label={`${label} (FR)`} name={`${name}Fr`} defaultValue={defaults?.fr ?? ""} rows={rows} {...common} />
          <TextArea label={`${label} (AR)`} name={`${name}Ar`} defaultValue={defaults?.ar ?? ""} rows={rows} dir="rtl" {...common} />
        </>
      ) : (
        <>
          <TextField label={`${label} (FR)`} name={`${name}Fr`} defaultValue={defaults?.fr ?? ""} {...common} />
          <TextField label={`${label} (AR)`} name={`${name}Ar`} defaultValue={defaults?.ar ?? ""} dir="rtl" {...common} />
        </>
      )}
    </div>
  );
}

export function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="card p-5">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}
