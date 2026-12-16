"use client";

import { StoreIcon } from "@/components/store/icons";
import Link from "next/link";
import { startTransition, useActionState, useEffect } from "react";
import { useCart } from "./cart";
import { placeOrder, type StoreFormState } from "@/app/[lang]/actions";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/fr";
import { href } from "@/lib/routes";
import { formatPrice } from "@/lib/utils";
import { trackPurchase } from "@/lib/analytics";

export function CartAndCheckout({ locale, t }: { locale: Locale; t: Pick<Dictionary, "cart" | "errors" | "product"> }) {
  const { items, subtotal, toConfirm, ready, setQuantity, remove, clear } = useCart();
  const [state, action, pending] = useActionState<StoreFormState, FormData>(placeOrder, undefined);

  const success = state?.ok ? state : null;
  useEffect(() => {
    if (!success) return;
    clear();
    if (success.purchase) trackPurchase(success.purchase);
  }, [success, clear]);

  if (success) {
    return (
      <div className="checkout-box mx-auto max-w-lg text-center">
        <StoreIcon name="check" size={56} className="mx-auto mb-2" />
        <h2 className="text-2xl font-bold">{t.cart.successTitle}</h2>
        <p className="muted">{t.cart.successText.replace("{number}", String(success.orderNumber))}</p>
        <Link href={href(locale, "/")} className="button primary mx-auto">{t.cart.backHome}</Link>
      </div>
    );
  }

  if (!ready) return <div className="h-64 animate-pulse rounded-3xl bg-white" />;

  if (items.length === 0) {
    return (
      <div className="empty-box">
        <p>{t.cart.empty}</p>
        <Link href={href(locale, "/catalogue")} className="button primary mt-6">{t.cart.continue} <span>↗</span></Link>
      </div>
    );
  }

  const fieldError = (k: "name" | "phone" | "message") =>
    state && !state.ok && state.fieldErrors?.[k] ? <span className="error">{state.fieldErrors[k]}</span> : null;

  return (
    <div className="cart-layout">
      <div className="cart-lines">
        {items.map((item) => {
          const name = locale === "ar" ? item.nameAr : item.nameFr;
          return (
            <div key={item.productId} className="cart-line">
              <Link href={href(locale, `/${item.slug}`)} className="thumb">
                {item.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.image} alt="" />
                )}
              </Link>
              <div className="grid gap-2">
                <Link href={href(locale, `/${item.slug}`)} className="font-semibold hover:underline">{name}</Link>
                {item.onRequest ? <span className="to-confirm">{t.cart.toConfirm}</span> : <span className="muted">{formatPrice(item.price, locale)}</span>}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="qty-control" aria-label={t.product.quantity}>
                    <button type="button" onClick={() => setQuantity(item.productId, item.quantity - 1)} aria-label="-">−</button>
                    <span>{item.quantity}</span>
                    <button type="button" onClick={() => setQuantity(item.productId, item.quantity + 1)} aria-label="+">+</button>
                  </div>
                  <button type="button" onClick={() => remove(item.productId)} className="text-sm text-red-700 underline">
                    {t.cart.remove}
                  </button>
                </div>
              </div>
              <p className="font-bold">{item.onRequest ? "—" : formatPrice(item.price * item.quantity, locale)}</p>
            </div>
          );
        })}
      </div>

      <div className="checkout-box">
        <div className="flex justify-between text-xl font-bold">
          <span>{t.cart.total}</span>
          <span>{subtotal > 0 || !toConfirm ? formatPrice(subtotal, locale) : t.cart.toConfirm}</span>
        </div>
        {toConfirm > 0 && subtotal > 0 && <p className="cart-to-confirm">{t.cart.plusToConfirm.replace("{n}", String(toConfirm))}</p>}
        {toConfirm > 0 && <p className="muted">{t.cart.toConfirmNote}</p>}
        <p className="muted">{t.cart.deliveryNote}</p>
        <hr className="border-[var(--line)]" />
        <div>
          <h2 className="text-lg font-bold">{t.cart.checkoutTitle}</h2>
          <p className="muted mt-1">{t.cart.checkoutText}</p>
        </div>
        {state && !state.ok && <div role="alert" className="alert error">{state.error}</div>}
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
          <input type="hidden" name="cart" value={JSON.stringify(items.map((i) => ({ productId: i.productId, quantity: i.quantity })))} />
          <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
          <label className="field">
            <span>{t.cart.name} *</span>
            <input name="name" required autoComplete="name" />
            {fieldError("name")}
          </label>
          <label className="field">
            <span>{t.cart.phone} *</span>
            <input name="phone" type="tel" required autoComplete="tel" inputMode="tel" placeholder="06 12 34 56 78" dir="ltr" />
            {fieldError("phone")}
          </label>
          <label className="field">
            <span>{t.cart.message}</span>
            <textarea name="message" rows={3} />
          </label>
          <button type="submit" disabled={pending} className="button primary justify-center">
            {pending ? t.cart.submitting : toConfirm ? t.cart.submit : `${t.cart.submit} — ${formatPrice(subtotal, locale)}`}
          </button>
        </form>
      </div>
    </div>
  );
}
