import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/fr";
import { pick, type Block } from "@/lib/page-blocks";
import { getBlockProducts } from "@/lib/store";
import { ProductRail } from "./product-card";
import { ContactForm } from "./contact-form";
import { RichText, SmartLink } from "./rich-text";

type Ctx = { locale: Locale; t: Dictionary };

/** Renders the blocks of a page created with the page builder. */
export function PageBlocks({ blocks, locale, t, title }: Ctx & { blocks: Block[]; title: string }) {
  // Pages that don't start with a banner get a plain title so there is always one <h1>
  const hasHero = blocks[0]?.type === "hero";
  return (
    <>
      {!hasHero && (
        <header className="wrap page-title">
          <h1>{title}</h1>
        </header>
      )}
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} locale={locale} t={t} first={i === 0} />
      ))}
    </>
  );
}

function Button({ url, label, locale, light }: { url: string; label: string; locale: Locale; light?: boolean }) {
  if (!url || !label) return null;
  return (
    <SmartLink url={url} locale={locale} className={`button ${light ? "light" : "primary"}`}>
      {label} <span>↗</span>
    </SmartLink>
  );
}

function Img({ src, alt = "" }: { src: string; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" />;
}

async function BlockView({ block: b, locale, t, first }: Ctx & { block: Block; first: boolean }) {
  const L = (field: string) => pick(b as Record<string, unknown>, field, locale);
  const H = first ? "h1" : "h2";
  switch (b.type) {
    case "hero":
      return (
        <section className="page-hero">
          {b.image ? <Img src={b.image} /> : <div className="hero-placeholder" />}
          <div className="cinema-shade" />
          <div className="wrap">
            {L("title") && <H>{L("title")}</H>}
            {L("text") && <p>{L("text")}</p>}
            <Button url={b.ctaHref} label={L("cta")} locale={locale} light />
          </div>
        </section>
      );
    case "text":
      return (
        <section className="wrap block-text">
          {L("title") && <H>{L("title")}</H>}
          <RichText text={L("body")} locale={locale} />
        </section>
      );
    case "image":
      return b.image ? (
        <figure className={b.wide ? "block-image wide" : "block-image wrap"}>
          <Img src={b.image} alt={L("caption")} />
          {L("caption") && <figcaption className="media-caption wrap">{L("caption")}</figcaption>}
        </figure>
      ) : null;
    case "imageText":
      return (
        <section className={`wrap split${b.imageRight ? " reverse" : ""}`}>
          <div className="split-media">{b.image ? <Img src={b.image} alt={L("title")} /> : <div className="editorial-placeholder" />}</div>
          <div className="split-copy">
            {L("title") && <H>{L("title")}</H>}
            <RichText text={L("body")} locale={locale} />
            <Button url={b.ctaHref} label={L("cta")} locale={locale} />
          </div>
        </section>
      );
    case "cards":
      return (
        <section className="wrap block-section">
          {L("title") && <H className="block-heading">{L("title")}</H>}
          <div className="tile-grid">
            {b.items.map((item, i) => {
              const content = (
                <>
                  <div className="tile-media">{item.image ? <Img src={item.image} alt={pick(item, "title", locale)} /> : <div className="editorial-placeholder" />}</div>
                  <h3>{pick(item, "title", locale)}</h3>
                  {pick(item, "text", locale) && <p>{pick(item, "text", locale)}</p>}
                </>
              );
              return item.href ? (
                <SmartLink key={i} url={item.href} locale={locale} className="tile">{content}</SmartLink>
              ) : (
                <div key={i} className="tile">{content}</div>
              );
            })}
          </div>
        </section>
      );
    case "products": {
      const value = b.source === "collection" ? b.collection : b.products;
      const products = await getBlockProducts(b.source, value, b.limit);
      if (products.length === 0) return null;
      return (
        <section className="wrap block-section">
          {L("title") && <H className="block-heading">{L("title")}</H>}
          <ProductRail products={products} locale={locale} t={t} />
        </section>
      );
    }
    case "faq":
      return (
        <section className="wrap product-faq block-section">
          {L("title") && <H>{L("title")}</H>}
          <div className="product-faq-list">
            {b.items.map((f, i) => (
              <details key={i}>
                <summary>{pick(f, "q", locale)}</summary>
                <RichText text={pick(f, "a", locale)} locale={locale} className="faq-answer" />
              </details>
            ))}
          </div>
        </section>
      );
    case "cta":
      return (
        <section className="wrap block-section">
          <div className="cta-band">
            <div>
              {L("title") && <H>{L("title")}</H>}
              {L("text") && <p>{L("text")}</p>}
            </div>
            <Button url={b.href} label={L("label")} locale={locale} light />
          </div>
        </section>
      );
    case "contact":
      return (
        <section className="advice-studio section">
          <div className="wrap">
            <div>
              <H>{L("title") || t.contact.title}</H>
              <p className="intro">{L("text") || t.contact.text}</p>
            </div>
            <div className="advice-studio-form">
              <ContactForm locale={locale} t={t.contact} />
            </div>
          </div>
        </section>
      );
  }
}
