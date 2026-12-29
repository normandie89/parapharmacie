import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/fr";
import { pick, type Block } from "@/lib/page-blocks";
import { getBlockProducts, getPageLinks } from "@/lib/store";
import { ProductRail } from "./product-card";
import { ContactForm } from "./contact-form";
import { cleanHtml } from "@/lib/sanitize";
import { Inline, RichText, SmartLink } from "./rich-text";

/** article = the block sits inside a blog article (narrow column, no page margins) */
type Ctx = { locale: Locale; t: Dictionary; article?: boolean; slug?: string };

/** Renders the extra blocks of a blog article, after its main text. */
export function ArticleBlocks({ blocks, locale, t }: Omit<Ctx, "article"> & { blocks: Block[] }) {
  if (blocks.length === 0) return null;
  return (
    <div className="article-blocks">
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} locale={locale} t={t} first={false} article />
      ))}
    </div>
  );
}

/** Renders the blocks of a page created with the page builder. */
export function PageBlocks({ blocks, locale, t, title, slug }: Ctx & { blocks: Block[]; title: string }) {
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
        <BlockView key={i} block={b} locale={locale} t={t} first={i === 0} slug={slug} />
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

async function BlockView({ block: b, locale, t, first, article, slug }: Ctx & { block: Block; first: boolean }) {
  const L = (field: string) => pick(b as Record<string, unknown>, field, locale);
  const H = first ? "h1" : "h2";
  // In an article the column already has its margins
  const box = (page: string) => (article ? `article-block ${page.replace(/\bwrap\b ?/, "")}` : page);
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
        <section className={box("wrap block-text")}>
          {L("title") && <H>{L("title")}</H>}
          <RichText text={L("body")} locale={locale} />
        </section>
      );
    case "image":
      return b.image ? (
        <figure className={article ? "article-block block-image" : b.wide ? "block-image wide" : "block-image wrap"}>
          <Img src={b.image} alt={L("caption")} />
          {L("caption") && <figcaption className={article ? "media-caption" : "media-caption wrap"}>{L("caption")}</figcaption>}
        </figure>
      ) : null;
    case "imageText":
      return (
        <section className={box(`wrap split${b.imageRight ? " reverse" : ""}`)}>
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
        <section className={box("wrap block-section")}>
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
        <section className={box("wrap block-section")}>
          {L("title") && <H className="block-heading">{L("title")}</H>}
          <ProductRail products={products} locale={locale} t={t} />
        </section>
      );
    }
    case "faq":
      return (
        <section className={box("wrap product-faq block-section")}>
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
        <section className={box("wrap block-section")}>
          <div className="cta-band">
            <div>
              {L("title") && <H>{L("title")}</H>}
              {L("text") && <p>{L("text")}</p>}
            </div>
            <Button url={b.href} label={L("label")} locale={locale} light />
          </div>
        </section>
      );
    case "pageLinks": {
      const pages = (await getPageLinks(b.prefix)).filter((pg) => pg.slug !== slug);
      if (pages.length === 0) return null;
      return (
        <section className={box("wrap block-section")}>
          {L("title") && <H className="block-heading">{L("title")}</H>}
          {L("text") && <p className="block-intro">{L("text")}</p>}
          <ul className="page-links">
            {pages.map((pg) => (
              <li key={pg.slug}>
                <SmartLink url={`/${pg.slug}`} locale={locale}>{(locale === "ar" && pg.titleAr) || pg.titleFr}</SmartLink>
              </li>
            ))}
          </ul>
        </section>
      );
    }
    case "html": {
      const html = cleanHtml(L("html"));
      return html.trim() ? <div className={box("wrap block-section html-block")} dangerouslySetInnerHTML={{ __html: html }} /> : null;
    }
    case "table": {
      const ar = locale === "ar";
      const rows = b.rowsFr.map((r, i) => r.map((c, j) => (ar && b.rowsAr[i]?.[j]?.trim()) || c));
      if (!rows.some((r) => r.some((c) => c.trim()))) return null;
      const head = b.header ? rows[0] : null;
      const body = b.header ? rows.slice(1) : rows;
      return (
        <section className={box("wrap block-section")}>
          {L("title") && <H className="block-heading">{L("title")}</H>}
          <div className="table-scroll">
            <table className="content-table">
              {head && (
                <thead>
                  <tr>{head.map((c, j) => <th key={j} scope="col"><Inline text={c} locale={locale} /></th>)}</tr>
                </thead>
              )}
              <tbody>
                {body.map((r, i) => (
                  <tr key={i}>{r.map((c, j) => <td key={j}><Inline text={c} locale={locale} /></td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          {L("note") && <p className="table-note">{L("note")}</p>}
        </section>
      );
    }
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
