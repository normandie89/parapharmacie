"use client";

import { startTransition, useActionState } from "react";
import { submitContact, type StoreFormState } from "@/app/[lang]/actions";
import { StoreIcon } from "./icons";
import type { Locale } from "@/i18n/config";

type Labels = {
  askPrice: string;
  askPriceText: string;
  askPriceWhatsapp: string;
  askPriceNote: string;
  askPriceSent: string;
  name: string;
  phone: string;
  submitting: string;
};

/** "Price on request" products: a short callback form + WhatsApp, instead of "Add to cart". */
export function PriceRequest({ locale, product, whatsappHref, labels }: { locale: Locale; product: string; whatsappHref: string; labels: Labels }) {
  const [state, action, pending] = useActionState<StoreFormState, FormData>(submitContact, undefined);
  if (state?.ok) {
    return (
      <div id="prix" className="price-request">
        <p className="alert success flex items-center gap-2"><StoreIcon name="check" /> {labels.askPriceSent}</p>
      </div>
    );
  }
  const err = (k: "name" | "phone") => (state && !state.ok && state.fieldErrors?.[k] ? <span className="error">{state.fieldErrors[k]}</span> : null);
  return (
    <div id="prix" className="price-request">
      <p className="price-request-text">{labels.askPriceText}</p>
      <form
        className="form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          startTransition(() => action(fd));
        }}
      >
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="product" value={product} />
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <div className="form-row">
          <label className="field">
            <span>{labels.name} *</span>
            <input name="name" required autoComplete="name" />
            {err("name")}
          </label>
          <label className="field">
            <span>{labels.phone} *</span>
            <input name="phone" type="tel" required inputMode="tel" placeholder="06 12 34 56 78" dir="ltr" />
            {err("phone")}
          </label>
        </div>
        <label className="field">
          <span>{labels.askPriceNote}</span>
          <input name="message" />
        </label>
        <div className="price-request-actions">
          <button type="submit" className="button primary" disabled={pending}>
            {pending ? labels.submitting : labels.askPrice} <span>↗</span>
          </button>
          <a className="button whatsapp-button" href={whatsappHref} target="_blank" rel="noopener noreferrer">
            {labels.askPriceWhatsapp}
          </a>
        </div>
      </form>
    </div>
  );
}
