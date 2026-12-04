"use client";

/** Sort menu of the catalogue: reloads the results as soon as a choice is made. */
export function SortSelect({ name, defaultValue, form, options }: { name: string; defaultValue: string; form: string; options: { value: string; label: string }[] }) {
  return (
    <select name={name} defaultValue={defaultValue} form={form} onChange={(e) => e.currentTarget.form?.requestSubmit()}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}
