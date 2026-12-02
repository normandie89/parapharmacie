import Link from "next/link";
import type { Metadata } from "next";
import { getI18n } from "@/i18n/current";
import { getBrands, getFeaturedProducts, getHomeCollections } from "@/lib/store";
import { href } from "@/lib/routes";
import { localized } from "@/lib/utils";
import { site } from "@/config/site";
import { ProductRail } from "@/components/store/product-card";
import { ContactForm } from "@/components/store/contact-form";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getI18n();
  return { alternates: { canonical: href(locale, "/"), languages: { "fr-MA": "/", "ar-MA": "/ar" } } };
}

export default async function HomePage() {
  const { locale, t } = await getI18n();
  const [featured, brands, rails] = await Promise.all([getFeaturedProducts(10), getBrands(), getHomeCollections()]);
  const logoBrands = brands.length > 0 ? brands : [];
  const showcase = featured.filter((p) => p.image).slice(0, 3);

  return (
    <>
      {/* Hero */}
      <section className="cinema-hero" aria-label={t.meta.siteName}>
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
              <h1>
                {t.home.heroTitle[0]}
                <br />
                {t.home.heroTitle[1]}
              </h1>
              <p className="hero-intro">{t.home.heroText}</p>
              <div className="hero-ctas">
                <Link className="button light" href={href(locale, "/catalogue")}>{t.home.heroCta} <span>↗</span></Link>
                <Link className="hero-advice-link" href={href(locale, "/contact")}>{t.home.heroAdvice} ↗</Link>
              </div>
            </div>
          </div>
        </div>
        {logoBrands.length > 0 && (
          <section className="brand-section" aria-label={t.nav.brands}>
            <div className="marquee">
              <div className="logo-track">
                {[0, 1].map((g) => (
                  <div className="logo-group" key={g} aria-hidden={g === 1 || undefined}>
                    {/* Repeat short lists so the band always fills the screen */}
                    {Array.from({ length: Math.max(1, Math.ceil(8 / logoBrands.length)) }).flatMap((_, r) =>
                      logoBrands.map((b) => (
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

      {/* Showcase */}
      {showcase.length > 0 && (
        <section className="section wrap">
          <div className="showcase-stage">
            <div className="showcase-copy">
              <h2>
                <span>{t.home.showcase[0]}</span>
                <span>{t.home.showcase[1]}</span>
              </h2>
              <Link className="button primary" href={`${href(locale, "/catalogue")}?sort=newest`}>{t.home.showcaseCta} <span>↗</span></Link>
            </div>
            <div className="hero-products">
              {showcase.map((p) => (
                <Link key={p.id} href={href(locale, `/${p.slug}`)} className="hero-product-item">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image!} alt={localized(p, "name", locale)} />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured rail */}
      {featured.length > 0 && (
        <section className="section wrap">
          <div className="section-heading">
            <div>
              <h2>
                {t.home.featuredTitle[0]}
                <br />
                {t.home.featuredTitle[1]}
              </h2>
              <p>{t.home.featuredText}</p>
            </div>
            <Link className="text-link" href={href(locale, "/marques")}>{t.home.allBrands} ↗</Link>
          </div>
          <ProductRail products={featured} locale={locale} t={t} />
          <div className="rail-foot">
            <span>{t.home.railNote}</span>
            <Link href={href(locale, "/catalogue")}>{t.home.allCatalogue}</Link>
          </div>
        </section>
      )}

      {/* Editorial */}
      <section className="editorial-drive">
        <div className="detail-cinema">
          {site.editorialImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={site.editorialImage} alt="" />
          ) : (
            <div className="editorial-placeholder" />
          )}
          <div>
            <h2>
              {t.home.editorial[0]}
              <br />
              {t.home.editorial[1]}
            </h2>
            <Link className="button light" href={href(locale, "/catalogue")}>{t.home.editorialCta} <span>↗</span></Link>
          </div>
        </div>
      </section>

      {/* One rail per collection marked "show on home" */}
      {rails.map((c) => {
        const name = localized(c, "name", locale);
        const description = localized(c, "description", locale);
        return (
          <section key={c.id} className="section wrap">
            <div className="section-heading">
              <h2>{name}.</h2>
              <div>
                {description && <p>{description}</p>}
                <Link className="text-link mt-3" href={href(locale, `/${c.slug}`)}>{t.home.discover} — {name} ↗</Link>
              </div>
            </div>
            <ProductRail products={c.products} locale={locale} t={t} />
          </section>
        );
      })}

      {/* Engagements */}
      <section className="section wrap">
        <div className="choice-section">
          <h2>
            {t.home.engagementsTitle[0]}
            <br />
            {t.home.engagementsTitle[1]}
          </h2>
          <div className="choice-list">
            {t.home.engagements.map((e, i) => (
              <Link key={e.title} href={href(locale, i === 1 ? "/contact" : "/catalogue")}>
                <span className="num">0{i + 1}</span>
                <div>
                  <strong>{e.title}</strong>
                  <p>{e.text}</p>
                </div>
                <span aria-hidden>↗</span>
              </Link>
            ))}
          </div>
        </div>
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
