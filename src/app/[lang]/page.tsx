import Link from "next/link";
import type { Metadata } from "next";
import { getI18n } from "@/i18n/current";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/fr";
import { getBlockProducts, getBrands, getFeaturedProducts } from "@/lib/store";
import { href } from "@/lib/routes";
import { localized } from "@/lib/utils";
import { site } from "@/config/site";
import { getSiteSettings } from "@/lib/site-settings";
import type { HomeContent } from "@/content/home";
import { getHomeContent } from "@/lib/home-content";
import { ProductRail } from "@/components/store/product-card";
import { ContactForm } from "@/components/store/contact-form";
import { Inline } from "@/components/store/rich-text";
import { HeroProducts } from "@/components/store/hero-products";
import { MoroccoMap } from "@/components/store/morocco-map";

// Home page — same structure as the reference design:
// hero + brand band · showcase · selection rail · editorial · collection rails ·
// atelier (story + compact rail) · engagements · delivery · FAQ · advice studio

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getI18n();
  const c = await getHomeContent(locale);
  return {
    title: { absolute: c.meta.title },
    description: c.meta.description,
    alternates: { canonical: href(locale, "/"), languages: { "fr-MA": "/", "ar-MA": "/ar" } },
  };
}

function TwoLines({ lines }: { lines: [string, string] }) {
  return (
    <>
      {lines[0]}
      <br />
      {lines[1]}
    </>
  );
}

/** Section with a two-line heading, a short text, a link and the products of a collection */
async function CollectionRail({
  rail,
  locale,
  t,
}: {
  rail: HomeContent["homeCare"];
  locale: Locale;
  t: Dictionary;
}) {
  const products = await getBlockProducts("collection", rail.collection, 10);
  return (
    <section className="collection section extra-collection wrap">
      <div className="section-heading">
        <h2><TwoLines lines={rail.title} /></h2>
        <div>
          <p>{rail.text}</p>
          <Link className="text-link mt-3" href={href(locale, rail.link.href)}>{rail.link.label} <span>↗</span></Link>
        </div>
      </div>
      {products.length > 0 && <ProductRail products={products} locale={locale} t={t} />}
    </section>
  );
}

export default async function HomePage() {
  const { locale, t } = await getI18n();
  const c = await getHomeContent(locale);
  const [featured, brands, atelierProducts, shop] = await Promise.all([
    getFeaturedProducts(10),
    getBrands(),
    getBlockProducts("collection", c.atelier.collection, 10),
    getSiteSettings(),
  ]);
  const band = brands.length > 0 ? brands : c.brandsFallback.map((name) => ({ id: name, slug: "", name, logo: null as string | null }));
  const brandHref = (b: { slug: string; name: string }) =>
    b.slug ? `${href(locale, "/catalogue")}?brand=${b.slug}` : `${href(locale, "/catalogue")}?q=${encodeURIComponent(b.name)}`;

  const fill = (text: string) =>
    text.replace("{phone}", `[${shop.phone}](https://wa.me/${shop.whatsapp})`).replace("{email}", `[${shop.email}](mailto:${shop.email})`);
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: c.faq.items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.a.replace("{phone}", shop.phone).replace("{email}", shop.email).replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"),
      },
    })),
  };

  return (
    <>
      {/* Hero + brand band */}
      <section className="cinema-hero single-hero" aria-label={site.name}>
        <div className="hero-film">
          {site.heroVideo ? (
            <video className="hero-media" autoPlay muted playsInline poster={site.heroImage ?? undefined}>
              <source src={site.heroVideo} type="video/mp4" />
            </video>
          ) : site.heroImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="hero-media" src={site.heroImage} alt="" />
          ) : (
            <div className="hero-placeholder" />
          )}
          <div className="cinema-shade" />
          <div className="wrap relative w-full">
            <div className="hero-slide-copy">
              <h1><TwoLines lines={c.hero.title} /></h1>
              <p className="hero-intro">{c.hero.intro}</p>
              <div className="hero-ctas">
                <Link className="button light" href={href(locale, "/catalogue")}>{c.hero.cta} <span>↗</span></Link>
                <Link className="hero-advice-link" href={href(locale, "/contact")}>{c.hero.advice} <span>↗</span></Link>
              </div>
            </div>
          </div>
        </div>
        <section className="brand-section hero-brands" aria-label={t.nav.brands}>
          <div className="marquee">
            <div className="logo-track">
              {[0, 1].map((g) => (
                <div className="logo-group" key={g} aria-hidden={g === 1 || undefined}>
                  {/* Repeat short lists so the band always fills the screen */}
                  {Array.from({ length: Math.max(1, Math.ceil(8 / band.length)) }).flatMap((_, r) =>
                    band.map((b) => (
                      <Link key={`${r}-${b.id}`} className="brand-tile" href={brandHref(b)} tabIndex={g === 1 || r > 0 ? -1 : undefined}>
                        {b.logo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={b.logo} alt={g === 0 && r === 0 ? b.name : ""} />
                        ) : (
                          b.name
                        )}
                      </Link>
                    )),
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </section>

      {/* Showcase: three products on an arch, moving with the scroll */}
      <section className="section wrap">
        <div className="showcase-stage">
          <div className="showcase-copy">
            <p className="eyebrow">{c.showcase.eyebrow}</p>
            <h2>
              <span>{c.showcase.title[0]}</span>
              <span>{c.showcase.title[1]}</span>
            </h2>
            <p className="showcase-text">{c.showcase.text}</p>
            <ul className="showcase-points">
              {c.showcase.points.map((p) => <li key={p}>{p}</li>)}
            </ul>
            <Link className="button primary" href={href(locale, "/catalogue")}>{c.showcase.cta} <span>↗</span></Link>
          </div>
          <HeroProducts labels={c.hero.visualLabels} />
        </div>
      </section>

      {/* Selection */}
      <section className="collection section wrap">
        <div className="section-heading">
          <div>
            <h2><TwoLines lines={c.selection.title} /></h2>
            <p>{c.selection.text}</p>
          </div>
          <Link className="text-link" href={href(locale, c.selection.link.href)}>{c.selection.link.label} <span>↗</span></Link>
        </div>
        {featured.length > 0 && <ProductRail products={featured} locale={locale} t={t} />}
        <div className="rail-foot">
          <span>{c.selection.note}</span>
          <Link href={href(locale, "/catalogue")}>{c.selection.all}</Link>
        </div>
      </section>

      {/* Editorial */}
      <section className="editorial-drive cinematic-detail">
        <div className="detail-cinema">
          {site.editorialImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={site.editorialImage} alt="" />
          ) : (
            <div className="editorial-placeholder" />
          )}
          <div>
            <h2><TwoLines lines={c.editorial.title} /></h2>
            <Link className="button light" href={href(locale, "/catalogue")}>{c.editorial.cta} <span>↗</span></Link>
          </div>
        </div>
      </section>

      {/* Medical equipment for the home */}
      <CollectionRail rail={c.homeCare} locale={locale} t={t} />

      {/* Atelier: story card + compact rail */}
      <section className="collection section atelier wrap">
        <div className="section-heading">
          <div>
            <h2><TwoLines lines={c.atelier.title} /></h2>
          </div>
          <p>{c.atelier.text}</p>
        </div>
        <div className="atelier-layout">
          <div className="format-story">
            {site.atelierImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={site.atelierImage} alt="" loading="lazy" />
            ) : (
              <div className="editorial-placeholder" />
            )}
            <div>
              <span>{c.atelier.eyebrow}</span>
              <h3><TwoLines lines={c.atelier.storyTitle} /></h3>
              <Link className="story-link" href={href(locale, c.atelier.storyLink.href)}>{c.atelier.storyLink.label}</Link>
            </div>
          </div>
          <div className="atelier-products">
            {atelierProducts.length > 0 && <ProductRail products={atelierProducts} locale={locale} t={t} compact />}
            <Link className="text-link" href={href(locale, c.atelier.link.href)}>{c.atelier.link.label}</Link>
          </div>
        </div>
      </section>

      {/* Medical devices: one rail per collection */}
      {c.devices.map((rail) => (
        <CollectionRail key={rail.collection} rail={rail} locale={locale} t={t} />
      ))}

      {/* Engagements */}
      <section className="choice-section section wrap">
        <h2><TwoLines lines={c.engagements.title} /></h2>
        <div className="choice-list">
          {c.engagements.items.map((e, i) => (
            <Link key={e.title} href={href(locale, e.href)}>
              <span className="num">0{i + 1}</span>
              <div>
                <strong>{e.title}</strong>
                <p>{e.text}</p>
              </div>
              <span aria-hidden>↗</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Delivery: text + map of Morocco */}
      <section className="delivery-section section wrap pt-0">
        <div className="delivery-copy">
          <h2><TwoLines lines={c.delivery.title} /></h2>
          <p>{c.delivery.text}</p>
          <dl className="delivery-facts">
            {c.delivery.facts.map(([value, label]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <Link className="text-link" href={href(locale, c.delivery.link.href)}>{c.delivery.link.label} <span>↗</span></Link>
        </div>
        <div className="delivery-map">
          <MoroccoMap locale={locale} label={c.delivery.mapLabel} />
        </div>
      </section>

      {/* FAQ */}
      <section className="product-faq section wrap pt-0">
        <p className="eyebrow">{c.faq.eyebrow}</p>
        <h2>{c.faq.title}</h2>
        <div className="product-faq-list">
          {c.faq.items.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p><Inline text={fill(f.a)} locale={locale} /></p>
            </details>
          ))}
        </div>
        <Link className="button primary" href={href(locale, "/contact")}>{c.faq.cta} <span>↗</span></Link>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} />
      </section>

      {/* Advice studio */}
      <section className="advice-studio section">
        <div className="wrap">
          <div>
            <h2>
              {t.home.adviceTitle[0]}
              <br />
              {t.home.adviceTitle[1]} <em>{t.home.adviceTitle[2]}</em>
            </h2>
            <p className="intro">{t.home.adviceText}</p>
          </div>
          <div className="advice-studio-form">
            <p>{t.home.adviceForm}</p>
            <ContactForm locale={locale} t={t.contact} />
          </div>
        </div>
      </section>
    </>
  );
}
