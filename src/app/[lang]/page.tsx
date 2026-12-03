import Link from "next/link";
import type { Metadata } from "next";
import { getI18n } from "@/i18n/current";
import { getBrands, getCollections, getFeaturedProducts, getHomeCollections } from "@/lib/store";
import { href } from "@/lib/routes";
import { localized } from "@/lib/utils";
import { site } from "@/config/site";
import { homeContent } from "@/content/home";
import { ProductRail } from "@/components/store/product-card";
import { ContactForm } from "@/components/store/contact-form";
import { Inline, RichText } from "@/components/store/rich-text";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getI18n();
  const c = homeContent[locale];
  return {
    title: { absolute: c.meta.title },
    description: c.meta.description,
    alternates: { canonical: href(locale, "/"), languages: { "fr-MA": "/", "ar-MA": "/ar" } },
  };
}

export default async function HomePage() {
  const { locale, t } = await getI18n();
  const c = homeContent[locale];
  const [featured, brands, rails, collections] = await Promise.all([
    getFeaturedProducts(10),
    getBrands(),
    getHomeCollections(),
    getCollections(),
  ]);
  const categories = collections.filter((col) => !col.parentId).slice(0, 8);
  // Image of a collection, used to illustrate the sections that link to it
  const imageOf = (path: string) => collections.find((col) => `/${col.slug}` === path)?.image ?? null;

  // Contact placeholders in the texts
  const phoneLink = `[${site.phone}](https://wa.me/${site.whatsapp})`;
  const emailLink = `[${site.email}](mailto:${site.email})`;
  const fill = (text: string) =>
    text
      .replace("{whatsapp}", `[${c.howTo.whatsappText.replace("{phone}", site.phone)}](https://wa.me/${site.whatsapp})`)
      .replace("{phone}", phoneLink)
      .replace("{email}", emailLink);

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: c.faq.items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.a
          .replace("{phone}", site.phone)
          .replace("{email}", site.email)
          .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"),
      },
    })),
  };

  const brandNames = brands.length > 0 ? brands : c.brands.fallback.map((name) => ({ id: name, slug: "", name, logo: null }));

  return (
    <>
      {/* Hero */}
      <section className="cinema-hero" aria-label={site.name}>
        <div className="hero-film">
          {site.heroVideo ? (
            <video className="hero-media" autoPlay muted loop playsInline poster={site.heroImage ?? undefined}>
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
              <h1>{c.hero.title}</h1>
              <p className="hero-subtitle">{c.hero.subtitle}</p>
              <p className="hero-intro">{c.hero.text}</p>
              <div className="hero-ctas">
                <Link className="button light" href={href(locale, "/catalogue")}>{c.hero.cta} <span>↗</span></Link>
                <Link className="hero-advice-link" href={href(locale, "/contact")}>{t.home.heroAdvice} ↗</Link>
              </div>
              <ul className="hero-points">
                {c.hero.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        {brands.length > 0 && (
          <section className="brand-section" aria-label={t.nav.brands}>
            <div className="marquee">
              <div className="logo-track">
                {[0, 1].map((g) => (
                  <div className="logo-group" key={g} aria-hidden={g === 1 || undefined}>
                    {/* Repeat short lists so the band always fills the screen */}
                    {Array.from({ length: Math.max(1, Math.ceil(8 / brands.length)) }).flatMap((_, r) =>
                      brands.map((b) => (
                        <Link key={`${r}-${b.id}`} className="brand-tile" href={`${href(locale, "/catalogue")}?brand=${b.slug}`} tabIndex={g === 1 || r > 0 ? -1 : undefined}>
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
        )}
      </section>

      {/* Categories (collections from the admin) */}
      {categories.length > 0 && (
        <section className="section wrap">
          <div className="section-heading">
            <h2>{c.categories.title}</h2>
            <Link className="text-link" href={href(locale, "/catalogue")}>{c.selection.cta} ↗</Link>
          </div>
          <div className="tile-grid">
            {categories.map((col) => {
              const name = localized(col, "name", locale);
              const description = localized(col, "description", locale);
              return (
                <Link key={col.id} href={href(locale, `/${col.slug}`)} className="tile">
                  <div className="tile-media">
                    {col.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={col.image} alt={name} loading="lazy" />
                    ) : (
                      <div className="editorial-placeholder" />
                    )}
                  </div>
                  <h3>{name}</h3>
                  {description && <p className="line-clamp-2">{description.split("\n")[0]}</p>}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Selection */}
      {featured.length > 0 && (
        <section className="section wrap pt-0">
          <div className="section-heading">
            <h2>{c.selection.title}</h2>
            <Link className="text-link" href={href(locale, "/catalogue")}>{c.selection.cta} ↗</Link>
          </div>
          <ProductRail products={featured} locale={locale} t={t} />
          <div className="rail-foot">
            <span>{t.home.railNote}</span>
            <Link href={href(locale, "/catalogue")}>{t.home.allCatalogue}</Link>
          </div>
        </section>
      )}

      {/* Medical equipment for the home */}
      <section className="wrap split">
        <div className="split-media">
          {imageOf(c.homeCare.href) ?? site.editorialImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={(imageOf(c.homeCare.href) ?? site.editorialImage)!} alt="" loading="lazy" />
          ) : (
            <div className="editorial-placeholder" />
          )}
        </div>
        <div className="split-copy">
          <h2>{c.homeCare.title}</h2>
          <RichText text={c.homeCare.body} locale={locale} />
          <Link className="button primary" href={href(locale, c.homeCare.href)}>{c.homeCare.cta} <span>↗</span></Link>
        </div>
      </section>

      {/* Orthopedics & mobility */}
      <section className="section wrap">
        <div className="split reverse pt-0">
          <div className="split-copy">
            <h2>{c.orthopedics.title}</h2>
            <RichText text={c.orthopedics.body} locale={locale} />
            <Link className="button primary" href={href(locale, c.orthopedics.href)}>{c.orthopedics.cta} <span>↗</span></Link>
          </div>
          <div className="tile-grid two">
            {c.orthopedics.tiles.map((tile) => {
              const img = imageOf(tile.href);
              return (
                <Link key={tile.href} href={href(locale, tile.href)} className="tile">
                  <div className="tile-media">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {img ? <img src={img} alt={tile.title} loading="lazy" /> : <div className="editorial-placeholder" />}
                  </div>
                  <h3>{tile.title}</h3>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Medical devices */}
      <section className="section wrap pt-0">
        <div className="section-heading">
          <h2>{c.devices.title}</h2>
          <p>{c.devices.intro}</p>
        </div>
        <div className="device-grid">
          {c.devices.cards.map((card) => {
            const img = imageOf(card.href);
            return (
              <article key={card.href} className="device-card">
                <Link href={href(locale, card.href)} className="tile-media" tabIndex={-1} aria-hidden>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {img ? <img src={img} alt="" loading="lazy" /> : <div className="editorial-placeholder" />}
                </Link>
                <h3>{card.title}</h3>
                <p><Inline text={card.body} locale={locale} /></p>
                <Link className="text-link" href={href(locale, card.href)}>{card.cta} ↗</Link>
              </article>
            );
          })}
        </div>
      </section>

      {/* One rail per collection marked "show on home" */}
      {rails.map((col) => {
        const name = localized(col, "name", locale);
        const description = localized(col, "description", locale);
        return (
          <section key={col.id} className="section wrap pt-0">
            <div className="section-heading">
              <h2>{name}</h2>
              <div>
                {description && <p>{description}</p>}
                <Link className="text-link mt-3" href={href(locale, `/${col.slug}`)}>{t.home.discover} — {name} ↗</Link>
              </div>
            </div>
            <ProductRail products={col.products} locale={locale} t={t} />
          </section>
        );
      })}

      {/* Marrakech + delivery */}
      <section className="section local-section">
        <div className="wrap local-grid">
          <div>
            <h2>{c.local.title}</h2>
            <RichText text={c.local.body} locale={locale} />
          </div>
          <aside className="info-box">
            <h3>{c.local.boxTitle}</h3>
            <ul>
              {c.local.delivery.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
            <ul className="info-contact">
              <li><a href={site.mapsUrl} target="_blank" rel="noreferrer">{site.address}</a></li>
              <li>
                <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noreferrer" dir="ltr">{site.phone}</a> {c.local.whatsappLabel}
              </li>
              <li><a href={`mailto:${site.email}`}>{site.email}</a></li>
            </ul>
          </aside>
        </div>
      </section>

      {/* How to order */}
      <section className="section wrap">
        <div className="choice-section">
          <div>
            <h2>{c.howTo.title}</h2>
            <p className="mt-4 max-w-md text-[var(--ink-soft)]">{c.howTo.intro}</p>
          </div>
          <div>
            <ol className="choice-list steps">
              {c.howTo.steps.map((s, i) => (
                <li key={s.title}>
                  <span className="num">0{i + 1}</span>
                  <div>
                    <strong>{s.title}</strong>
                    <p>{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-[var(--ink-soft)]"><Inline text={fill(c.howTo.note)} locale={locale} /></p>
          </div>
        </div>
      </section>

      {/* Why us */}
      <section className="editorial-drive">
        <div className="why-panel">
          <div className="why-media">
            {site.whyImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={site.whyImage} alt="" loading="lazy" />
            ) : (
              <div className="editorial-placeholder" />
            )}
          </div>
          <div className="why-copy">
            <h2>{c.why.title}</h2>
            <p>{c.why.intro}</p>
            <ul>
              {c.why.points.map((pt) => (
                <li key={pt.strong}>
                  <strong>{pt.strong}</strong>
                  {pt.text}
                </li>
              ))}
            </ul>
            <p><Inline text={c.why.outro} locale={locale} /></p>
          </div>
        </div>
      </section>

      {/* Brands */}
      <section className="section wrap">
        <div className="section-heading">
          <h2>{c.brands.title}</h2>
          <Link className="text-link" href={href(locale, "/marques")}>{t.home.allBrands} ↗</Link>
        </div>
        <div className="brands-text">
          <RichText text={c.brands.body} locale={locale} />
          <div className="brand-chips">
            {brandNames.map((b) => (
              <Link
                key={b.id}
                className="chip"
                href={b.slug ? `${href(locale, "/catalogue")}?brand=${b.slug}` : `${href(locale, "/catalogue")}?q=${encodeURIComponent(b.name)}`}
              >
                {b.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="product-faq section wrap pt-0">
        <h2>{c.faq.title}</h2>
        <div className="product-faq-list">
          {c.faq.items.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p><Inline text={fill(f.a)} locale={locale} /></p>
            </details>
          ))}
        </div>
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
