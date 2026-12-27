import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { Inter, Noto_Sans_Arabic } from "next/font/google";
import { dir, isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getCollections, getFooterPages } from "@/lib/store";
import { siteUrl } from "@/lib/seo";
import { localized } from "@/lib/utils";
import { getSiteSettings } from "@/lib/site-settings";
import { getAnnouncement } from "@/lib/home-content";
import { CartProvider } from "@/components/store/cart";
import { Footer, Header } from "@/components/store/header";
import { Reveal } from "@/components/store/reveal";
import { CartToast, WhatsAppFloat } from "@/components/store/header-client";
import "../globals.css";
import "./store.css";

const latin = Inter({ subsets: ["latin"], variable: "--font-latin" });
const arabic = Noto_Sans_Arabic({ subsets: ["arabic"], variable: "--font-arabic" });

export function generateStaticParams() {
  return locales.map((l) => ({ lang: l }));
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await lang();
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${t.meta.siteName} — ${t.meta.tagline}`, template: `%s — ${t.meta.siteName}` },
    description: t.meta.description,
    applicationName: t.meta.siteName,
    other: { "theme-color": "#091e29" },
  };
}

export default async function StoreLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await lang();
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const footerPages = (await getFooterPages()).map((p) => ({ slug: p.slug, name: localized(p, "title", locale) }));
  const allCollections = await getCollections();
  const site = await getSiteSettings();
  const bar = await getAnnouncement(locale);
  const collections = allCollections
    .filter((c) => !c.parentId)
    .map((c) => ({ slug: c.slug, name: localized(c, "name", locale) }));
  // Collection tree for the catalogue mega menu
  const menu = allCollections
    .filter((c) => !c.parentId)
    .map((c) => ({
      slug: c.slug,
      name: localized(c, "name", locale),
      description: localized(c, "description", locale)?.split("\n")[0] ?? null,
      icon: c.icon,
      espace: c.espace,
      children: allCollections.filter((s) => s.parentId === c.id).map((s) => ({ slug: s.slug, name: localized(s, "name", locale) })),
    }));

  return (
    <html lang={locale} dir={dir(locale)} className={`store ${latin.variable} ${arabic.variable}`}>
      {site.gtmId && (
        <head>
          <script
            // Google Tag Manager. gtmId only matches GTM-[A-Z0-9], checked in site-settings.ts
            dangerouslySetInnerHTML={{
              __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${site.gtmId}');`,
            }}
          />
        </head>
      )}
      <body className="store flex min-h-screen flex-col">
        {site.gtmId && (
          <noscript>
            <iframe src={`https://www.googletagmanager.com/ns.html?id=${site.gtmId}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} />
          </noscript>
        )}
        <CartProvider>
          <Header locale={locale} t={t} menu={menu} bar={bar} />
          <main id="main" className="flex-1">{children}</main>
          <Footer locale={locale} t={t} collections={collections} pages={footerPages} shop={site} />
          <Suspense fallback={null}>
            <Reveal />
          </Suspense>
          <CartToast locale={locale} labels={{ added: t.product.added, viewCart: t.product.viewCart }} />
          <WhatsAppFloat number={site.whatsapp} hello={t.product.whatsappHello} question={t.product.whatsappQuestion}>
            <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden>
              <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3Z" />
            </svg>
          </WhatsAppFloat>
        </CartProvider>
      </body>
    </html>
  );
}
