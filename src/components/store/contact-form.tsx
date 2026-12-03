"use client";

import { StoreIcon } from "@/components/store/icons";
import { startTransition, useActionState } from "react";
import { submitContact, type StoreFormState } from "@/app/[lang]/actions";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/fr";

export function ContactForm({ locale, t }: { locale: Locale; t: Dictionary["contact"] }) {
  const [state, action, pending] = useActionState<StoreFormState, FormData>(submitContact, undefined);

  if (state?.ok) return <div className="alert success flex items-center gap-2"><StoreIcon name="check" /> {t.success}</div>;
  const err = (k: "name" | "phone" | "message") =>
    state && !state.ok && state.fieldErrors?.[k] ? <span className="error">{state.fieldErrors[k]}</span> : null;

  return (
    <form
          action={action}
          className="form-grid"
          onSubmit={(e) => {
            // Keep what the customer typed if the server returns an error
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            startTransition(() => action(fd));
          }}
        >
      <input type="hidden" name="locale" value={locale} />
      {/* Spam trap: hidden from humans */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="field">
        <span>{t.name} *</span>
        <input name="name" required autoComplete="name" />
        {err("name")}
      </label>
      <div className="form-row">
        <label className="field">
          <span>{t.phone} *</span>
          <input name="phone" type="tel" required inputMode="tel" placeholder="06 12 34 56 78" dir="ltr" />
          {err("phone")}
        </label>
        <label className="field">
          <span>{t.email}</span>
          <input name="email" type="email" autoComplete="email" dir="ltr" />
        </label>
      </div>
      <label className="field">
        <span>{t.type}</span>
        <select name="type">
          <option value="CONTACT">{t.typeContact}</option>
          <option value="PRODUCT_REQUEST">{t.typeProductRequest}</option>
        </select>
      </label>
      <label className="field">
        <span>{t.message} *</span>
        <textarea name="message" rows={4} required />
        {err("message")}
      </label>
      <button type="submit" disabled={pending} className="button primary w-fit">
        {pending ? t.submitting : t.submit} <span>↗</span>
      </button>
    </form>
  );
}
