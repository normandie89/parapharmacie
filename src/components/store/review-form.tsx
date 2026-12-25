"use client";

import { startTransition, useActionState, useState } from "react";
import { submitReview, type ReviewFormState } from "@/app/[lang]/actions";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/fr";
import { StoreIcon } from "@/components/store/icons";

type Labels = Dictionary["reviews"];

/** "Donner mon avis": opens a short form; the review is published after the team approves it. */
export function ReviewForm({ productId, locale, t }: { productId: string; locale: Locale; t: Labels }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [state, action, pending] = useActionState<ReviewFormState, FormData>(submitReview, undefined);

  if (state?.ok)
    return (
      <div className="alert success review-thanks flex items-center gap-2">
        <StoreIcon name="check" /> {t.success}
      </div>
    );
  if (!open)
    return (
      <button type="button" className="button primary" onClick={() => setOpen(true)}>
        {t.write} <span>↗</span>
      </button>
    );

  const err = (k: "name" | "rating" | "comment" | "phone") =>
    state && !state.ok && state.fieldErrors?.[k] ? <span className="error">{state.fieldErrors[k]}</span> : null;
  const shown = hover || rating;

  return (
    <form
      className="form-grid review-form"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
    >
      <h3>{t.formTitle}</h3>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="productId" value={productId} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      <fieldset className="field star-input" onMouseLeave={() => setHover(0)}>
        <legend>{t.rating} *</legend>
        <div>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={n <= shown ? "on" : ""} onMouseEnter={() => setHover(n)}>
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} />
              <svg viewBox="0 0 24 24" aria-hidden><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" /></svg>
              <span className="sr-only">{t.stars.replace("{n}", String(n))}</span>
            </label>
          ))}
        </div>
        {err("rating")}
      </fieldset>

      <div className="form-row">
        <label className="field">
          <span>{t.name} *</span>
          <input name="name" required maxLength={60} autoComplete="given-name" placeholder={t.namePlaceholder} />
          {err("name")}
        </label>
        <label className="field">
          <span>{t.city}</span>
          <input name="city" maxLength={60} autoComplete="address-level2" />
        </label>
      </div>
      <label className="field">
        <span>{t.comment} *</span>
        <textarea name="comment" rows={4} required minLength={10} maxLength={1500} placeholder={t.commentPlaceholder} />
        {err("comment")}
      </label>
      <label className="field">
        <span>{t.phone}</span>
        <input name="phone" type="tel" inputMode="tel" placeholder="06 12 34 56 78" dir="ltr" />
        <small className="field-hint">{t.phoneHint}</small>
        {err("phone")}
      </label>
      {state && !state.ok && !state.fieldErrors && <p className="alert error">{state.error}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className="button primary w-fit">
          {pending ? t.submitting : t.submit} <span>↗</span>
        </button>
        <small className="muted">{t.moderation}</small>
      </div>
    </form>
  );
}
