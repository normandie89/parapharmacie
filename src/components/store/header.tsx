import { Logo } from "@/components/store/logo-mark";
import Link from "next/link";
import { StoreIcon } from "@/components/store/icons";
import { Suspense } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/fr";
import { href } from "@/lib/routes";
import type { SiteSettings } from "@/lib/site-settings";
import { CartLink, EspaceTabs, LanguageSwitch, MenuCloser } from "./header-client";
import { CollectionIcon, EspaceIcon } from "@/components/collection-icon";
import { ESPACES, ESPACE_INFO, espaceName, type EspaceKey } from "@/lib/espaces";

export type MenuCollection = {
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  espace: EspaceKey;
  children: { slug: string; name: string }[];
};

function navItems(locale: Locale, t: Dictionary) {
  return [
    { href: href(locale, "/"), label: t.nav.home },
    { href: href(locale, "/catalogue"), label: t.nav.products },
    { href: href(locale, "/marques"), label: t.nav.brands },
    { href: href(locale, "/blog"), label: t.nav.blog },
    { href: href(locale, "/contact"), label: t.nav.contact },
  ];
}

export type Announcement = { title: string; text: string; href: string } | null;

export function Header({ locale, t, menu = [], bar }: { locale: Locale; t: Dictionary; menu?: MenuCollection[]; bar: Announcement }) {
  const nav = navItems(locale, t);
  const catalogue = href(locale, "/catalogue");
  const otherLocaleHome = locale === "ar" ? "/" : "/ar";
  return (
    <>
      <a className="skip" href="#main">{t.nav.skip}</a>
      {bar &&
        (bar.href ? (
          <Link className="demo-bar" href={href(locale, bar.href)}>
            {bar.title && <strong>{bar.title}</strong>}
            {bar.text && <span>{bar.text}</span>}
          </Link>
        ) : (
          <div className="demo-bar">
            {bar.title && <strong>{bar.title}</strong>}
            {bar.text && <span>{bar.text}</span>}
          </div>
        ))}
      <header className="site-header">
        <div className="wrap relative">
          <Link href={href(locale, "/")} className="brand-home" aria-label={t.meta.siteName}>
            <Logo locale={locale} />
          </Link>
          <nav className="main-nav" aria-label="Navigation principale">
            {nav.map((n) =>
              n.href === catalogue && menu.length > 0 ? (
                <div key={n.href} className="mega">
                  <Link href={n.href} className="mega-trigger" aria-haspopup="true">
                    {n.label}
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
                  </Link>
                  <div className="mega-panel">
                    <div className="mega-inner">
                      <div className="mega-head">
                        <p className="eyebrow">{t.nav.collections}</p>
                        <Link href={catalogue} className="button primary">{t.nav.allProducts} <span>↗</span></Link>
                        <Link href={href(locale, "/marques")} className="text-link">{t.nav.brands} ↗</Link>
                      </div>
                      <EspaceTabs
                        items={ESPACES.map((e) => {
                          const list = menu.filter((c) => c.espace === e);
                          return {
                            key: e,
                            icon: <EspaceIcon espace={e} size={24} />,
                            label: espaceName(e, locale),
                            short: locale === "ar" ? ESPACE_INFO[e].shortAr : ESPACE_INFO[e].shortFr,
                            count: list.length,
                            panel:
                              list.length === 0 ? (
                                <p className="espace-empty">{t.nav.espaceSoon}</p>
                              ) : (
                                <ul className="mega-grid">
                                  {list.map((c) => (
                                    <li key={c.slug}>
                                      <Link href={href(locale, `/${c.slug}`)} className="mega-item">
                                        <span className="mega-icon"><CollectionIcon name={c.icon} /></span>
                                        <span>
                                          <strong>{c.name}</strong>
                                          {c.description && <small>{c.description}</small>}
                                        </span>
                                      </Link>
                                      {c.children.length > 0 && (
                                        <div className="mega-children">
                                          {c.children.map((s) => (
                                            <Link key={s.slug} href={href(locale, `/${s.slug}`)}>{s.name}</Link>
                                          ))}
                                        </div>
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              ),
                          };
                        })}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <Link key={n.href} href={n.href}>{n.label}</Link>
              ),
            )}
          </nav>
          <div className="header-actions">
            <Link href={`${href(locale, "/catalogue")}#search`} className="icon-link search-link" aria-label={t.nav.search}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
            </Link>
            <Suspense fallback={<a href={otherLocaleHome} className="icon-link">{t.nav.language}</a>}>
              <LanguageSwitch locale={locale} label={t.nav.language} />
            </Suspense>
            <CartLink locale={locale} label={t.nav.cart} />
            <details className="mobile-menu">
              <summary className="icon-link" aria-label={t.nav.menu}><StoreIcon name="menu" size={22} /></summary>
              <nav className="mobile-nav" aria-label="Navigation mobile">
                {nav.map((n) =>
                  n.href === catalogue && menu.length > 0 ? (
                    <details key={n.href} className="mobile-cats">
                      <summary>{n.label}</summary>
                      <div>
                        <Link href={catalogue} className="mobile-cat all">{t.nav.allProducts} ↗</Link>
                        {ESPACES.map((e) => {
                          const list = menu.filter((c) => c.espace === e);
                          if (list.length === 0) return null;
                          return (
                            <div key={e} className="mobile-espace">
                              <p className="mobile-espace-title"><EspaceIcon espace={e} size={18} /> {espaceName(e, locale)}</p>
                              {list.map((c) => (
                                <Link key={c.slug} href={href(locale, `/${c.slug}`)} className="mobile-cat">
                                  <span className="mega-icon"><CollectionIcon name={c.icon} size={20} /></span>
                                  {c.name}
                                </Link>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    </details>
                  ) : (
                    <Link key={n.href} href={n.href}>{n.label}</Link>
                  ),
                )}
                <Link href={`${href(locale, "/catalogue")}#search`}>⌕ {t.nav.search}</Link>
              </nav>
            </details>
          </div>
        </div>
        <Suspense fallback={null}>
          <MenuCloser />
        </Suspense>
      </header>
    </>
  );
}

type FooterLink = { slug: string; name: string };
export function Footer({ locale, t, collections, pages = [], shop: site }: { locale: Locale; t: Dictionary; collections: FooterLink[]; pages?: FooterLink[]; shop: SiteSettings }) {
  const hours = (locale === "ar" && site.hoursAr) || site.hoursFr;
  return (
    <footer className="footer-v5">
      <div className="wrap">
        <div className="footer-directory">
          <div className="footer-column">
            <h2>{t.footer.shop}</h2>
            <Link href={href(locale, "/catalogue")}>{t.footer.catalogue}</Link>
            <Link href={href(locale, "/marques")}>{t.nav.brands}</Link>
            {collections.slice(0, 6).map((c) => (
              <Link key={c.slug} href={href(locale, `/${c.slug}`)}>{c.name}</Link>
            ))}
          </div>
          <div className="footer-column">
            <h2>{t.footer.help}</h2>
            <Link href={href(locale, "/blog")}>{t.nav.blog}</Link>
            <Link href={href(locale, "/contact")}>{t.footer.contactUs}</Link>
            <Link href={href(locale, "/panier")}>{t.nav.cart}</Link>
            {pages.map((p) => (
              <Link key={p.slug} href={href(locale, `/${p.slug}`)}>{p.name}</Link>
            ))}
            <a className="mt-4 block" href={site.mapsUrl} target="_blank" rel="noreferrer">{site.address}</a>
            {site.ice && <p>ICE : {site.ice}</p>}
          </div>
          <div className="footer-column">
            <h2>{t.footer.question}</h2>
            <a className="footer-contact-phone" href={`tel:${site.phone.replace(/\s/g, "")}`} dir="ltr">{site.phone}</a>
            <a href={`mailto:${site.email}`}>{site.email}</a>
            {hours && <p>{hours}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <Link className="footer-pill" href={href(locale, "/contact")}>{t.footer.contactUs} <span>↗</span></Link>
              <Link className="footer-pill outline-pill" href={href(locale, "/catalogue")}>{t.footer.explore} <span>↗</span></Link>
            </div>
          </div>
        </div>
        <div className="footer-signature-row">
          <Link href={href(locale, "/")} className="footer-signature">{t.meta.siteName}</Link>
          <div className="footer-legal">
            <span>{t.footer.locale}</span>
            <p>{t.footer.legal}</p>
            <span>© {t.meta.siteName} — {t.footer.rights}</span>
            <a href="#main">↑ {t.footer.top}</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
