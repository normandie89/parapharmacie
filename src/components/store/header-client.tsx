"use client";

import { StoreIcon } from "@/components/store/icons";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useCart, type CartItem } from "./cart";
import type { Locale } from "@/i18n/config";
import { href } from "@/lib/routes";

export function CartLink({ locale, label }: { locale: Locale; label: string }) {
  const { count, ready } = useCart();
  return (
    <Link href={href(locale, "/panier")} className="cart-button" aria-label={label}>
      <StoreIcon name="bag" />
      <span className="label">{label}</span>
      <span className="count">{ready ? count : 0}</span>
    </Link>
  );
}

/** Same page in the other language: /x <-> /ar/x */
export function LanguageSwitch({ locale, label }: { locale: Locale; label: string }) {
  // French pages are served internally under /fr (see proxy.ts): on pages built ahead of time
  // usePathname() can return that internal path, so strip either prefix first.
  const path = usePathname().replace(/^\/(fr|ar)(?=\/|$)/, "") || "/";
  const target = locale === "ar" ? path : path === "/" ? "/ar" : `/ar${path}`;
  return (
    <a href={target} className="icon-link" lang={locale === "ar" ? "fr" : "ar"}>
      {label}
    </a>
  );
}

/** Small "added to cart" message at the bottom of the screen */
export function CartToast({ locale, labels }: { locale: Locale; labels: { added: string; viewCart: string } }) {
  const { lastAdded } = useCart();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!lastAdded) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 3500);
    return () => clearTimeout(t);
  }, [lastAdded]);
  if (!visible || !lastAdded) return null;
  return (
    <div className="toast" role="status">
      <span className="inline-flex items-center gap-2"><StoreIcon name="check" /> {labels.added}</span>
      <Link href={href(locale, "/panier")}>{labels.viewCart}</Link>
    </div>
  );
}

export function QuickAdd({ item, label }: { item: Omit<CartItem, "quantity">; label: string }) {
  const { add } = useCart();
  return (
    <button
      type="button"
      className="quick-add"
      aria-label={label}
      disabled={item.maxQuantity <= 0}
      onClick={() => add(item, 1)}
    >
      ＋
    </button>
  );
}

/** Horizontal product rail with ← → buttons */
export function Rail({ children, labels, compact }: { children: React.ReactNode; labels: { previous: string; next: string }; compact?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    el.scrollBy({ left: dir * (rtl ? -1 : 1) * el.clientWidth * 0.8, behavior: "smooth" });
  };
  return (
    <>
      <div className="collection-controls">
        <button type="button" aria-label={labels.previous} onClick={() => scroll(-1)}>
          <span className="rtl:inline-block rtl:rotate-180">←</span>
        </button>
        <button type="button" aria-label={labels.next} onClick={() => scroll(1)}>
          <span className="rtl:inline-block rtl:rotate-180">→</span>
        </button>
      </div>
      <div className={compact ? "product-rail compact-rail" : "product-rail"} ref={ref}>
        {children}
      </div>
    </>
  );
}

/** Closes the open menus (mobile menu, mega menu) after each navigation. */
export function MenuCloser() {
  const pathname = usePathname();
  useEffect(() => {
    document.querySelectorAll<HTMLDetailsElement>(".site-header details[open]").forEach((d) => (d.open = false));
    const active = document.activeElement;
    if (active instanceof HTMLElement && active.closest(".site-header .mega")) active.blur();
    // Hide the mega menu after a click; it reopens once the pointer has left it
    const mega = document.querySelector<HTMLElement>(".site-header .mega");
    if (!mega || !mega.matches(":hover")) return;
    mega.classList.add("is-closing");
    const reopen = () => mega.classList.remove("is-closing");
    mega.addEventListener("mouseleave", reopen, { once: true });
    return () => mega.removeEventListener("mouseleave", reopen);
  }, [pathname]);
  return null;
}

/** Espace tabs in the catalogue mega menu: hover, focus or click a tab to show its collections. */
export function EspaceTabs({
  items,
}: {
  items: { key: string; icon: React.ReactNode; label: string; short: string; count: number; panel: React.ReactNode }[];
}) {
  const [active, setActive] = useState(items[0]?.key);
  return (
    <div className="espace-tabs">
      <div className="espace-tablist" role="tablist" aria-orientation="vertical">
        {items.map((it) => (
          <button
            key={it.key}
            type="button"
            role="tab"
            id={`espace-tab-${it.key}`}
            aria-selected={active === it.key}
            aria-controls={`espace-panel-${it.key}`}
            className="espace-tab"
            onMouseEnter={() => setActive(it.key)}
            onFocus={() => setActive(it.key)}
            onClick={() => setActive(it.key)}
          >
            <span className="espace-icon">{it.icon}</span>
            <span>
              <strong>{it.label}</strong>
              <small>{it.short}</small>
            </span>
          </button>
        ))}
      </div>
      {items.map((it) => (
        <div key={it.key} id={`espace-panel-${it.key}`} role="tabpanel" aria-labelledby={`espace-tab-${it.key}`} hidden={active !== it.key} className="espace-panel">
          {it.panel}
        </div>
      ))}
    </div>
  );
}

/**
 * Floating WhatsApp button: the message names the page the visitor is on (worked out at the
 * moment of the tap, so it is right after moving between pages without a reload).
 */
export function WhatsAppFloat({ number, hello, question, children }: { number: string; hello: string; question: string; children: React.ReactNode }) {
  const base = `https://wa.me/${number}`;
  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const home = /^\/(ar)?\/?$/.test(location.pathname);
    const title = document.title.replace(/\s+[—|-]\s+[^—|-]+$/, "").trim();
    const text = home || !title ? hello : `${question.replace("{page}", title)}\n${location.origin}${location.pathname}`;
    e.currentTarget.href = `${base}?text=${encodeURIComponent(text)}`;
  };
  return (
    <a className="whatsapp-float" href={base} target="_blank" rel="noreferrer" aria-label="WhatsApp" onClick={onClick}>
      {children}
    </a>
  );
}
