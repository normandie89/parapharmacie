import { collectionDescription, ownTitle, pageDescription, productDescription, productTitle } from "@/lib/meta-text";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getI18n } from "@/i18n/current";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/fr";
import { getCollection, getCollections, getPage, getPagePreview, getProduct, resolveSlug } from "@/lib/store";
import { can, getCurrentAdmin } from "@/lib/auth";
import { href } from "@/lib/routes";
import { formatPrice, localized } from "@/lib/utils";
import { CatalogueView, GridSkeleton, parseFilters } from "@/components/store/catalogue-view";
import { ProductRail } from "@/components/store/product-card";
import { BuyLine, ProductGallery } from "@/components/store/product-detail";
import { getSiteSettings } from "@/lib/site-settings";
import { siteUrl } from "@/lib/seo";
import { RichText } from "@/components/store/rich-text";
import { PageBlocks } from "@/components/store/page-blocks";
import { StoreIcon } from "@/components/store/icons";
import { ProductReviews, RatingLine } from "@/components/store/reviews";
import { getReviewSummary } from "@/lib/reviews";
import { jsonLdString, pageSchema, productSchema } from "@/lib/product-schema";
import { MAX_QTY } from "@/lib/cart-limits";

type Props = PageProps<"/[lang]/[slug]">;

// x.com/{slug}: a collection, a product or a custom page (page builder)
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { locale } = await getI18n();
  const kind = await resolveSlug(slug);
  const languages = { "fr-MA": `/${slug}`, "ar-MA": `/ar/${slug}` };
  if (!kind) {
    const draft = await loadPagePreview(slug, searchParams);
    if (draft) return { title: `Aperçu : ${localized(draft, "title", locale)}`, robots: { index: false, follow: false } };
  }
  if (kind === "collection") {
    const c = (await getCollection(slug))!;
    const name = localized(c, "name", locale);
    return {
      title: (locale === "fr" && ownTitle(c.metaTitle)) || name,
      description:
        (locale === "fr" && c.metaDescription) || collectionDescription(locale, { name, description: localized(c, "description", locale) }),
      alternates: { canonical: href(locale, `/${slug}`), languages },
      openGraph: c.image ? { images: [c.image] } : undefined,
    };
  }
  if (kind === "product") {
    const p = (await getProduct(slug))!;
    const name = localized(p, "name", locale);
    return {
      title: (locale === "fr" && ownTitle(p.metaTitle)) || productTitle(name, p.brand?.name),
      description:
        (locale === "fr" && p.metaDescription) ||
        productDescription(locale, { name, shortDesc: localized(p, "shortDesc", locale), priceOnRequest: p.priceOnRequest }),
      alternates: { canonical: href(locale, `/${slug}`), languages },
      openGraph: p.image ? { images: [p.image] } : undefined,
    };
  }
  if (kind === "page") {
    const page = (await getPage(slug))!;
    const title = localized(page, "title", locale);
    const firstImage = page.blocks.find((b) => "image" in b && b.image) as { image: string } | undefined;
    return {
      title: (locale === "fr" && ownTitle(page.metaTitle)) || title,
      description: (locale === "fr" && page.metaDescription) || pageDescription(locale, page.blocks as Record<string, unknown>[]),
      alternates: { canonical: href(locale, `/${slug}`), languages },
      openGraph: firstImage ? { images: [firstImage.image] } : undefined,
    };
  }
  return {};
}

export default function SlugPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<GridSkeleton />}>
      <SlugContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function SlugContent({ params, searchParams }: Props) {
  const { slug } = await params;
  const { locale, t } = await getI18n();
  const kind = await resolveSlug(slug);
  if (kind === "collection") return <CollectionPage slug={slug} locale={locale} t={t} searchParams={await searchParams} />;
  if (kind === "product") return <ProductPage slug={slug} locale={locale} t={t} />;
  if (kind === "page") {
    const page = await getPage(slug);
    if (!page) notFound();
    const title = localized(page, "title", locale);
    // City pages sit under the "Matériel médical au Maroc" page in the breadcrumb
    const main = slug.startsWith("materiel-medical-") && slug !== "materiel-medical-maroc" ? await getPage("materiel-medical-maroc") : null;
    const jsonLd = pageSchema({
      locale,
      base: siteUrl(),
      settings: await getSiteSettings(),
      slug,
      name: (locale === "fr" && page.metaTitle) || title,
      title,
      description: (locale === "fr" && page.metaDescription) || pageDescription(locale, page.blocks as Record<string, unknown>[]),
      blocks: page.blocks,
      parent: main ? { name: localized(main, "title", locale), path: `/${main.slug}` } : null,
      collections: new Set((await getCollections()).map((c) => c.slug)),
    });
    return (
      <>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />
        <PageBlocks blocks={page.blocks} locale={locale} t={t} title={title} slug={page.slug} />
      </>
    );
  }
  const draft = await loadPagePreview(slug, searchParams);
  if (draft) {
    return (
      <>
        <div className="preview-bar" dir="ltr">
          <strong>Aperçu</strong>
          {draft.status === "PUBLISHED" ? " — cette page est publiée." : " — brouillon, invisible pour les visiteurs."}
          <Link href={`/admin/pages/${draft.id}`}>Retour à l&apos;éditeur</Link>
        </div>
        <PageBlocks blocks={draft.blocks} locale={locale} t={t} title={localized(draft, "title", locale)} slug={draft.slug} />
      </>
    );
  }
  notFound();
}

/** "?apercu=1" shows a draft page to a signed-in admin only (same rule as articles). */
async function loadPagePreview(slug: string, searchParams: Props["searchParams"]) {
  const { apercu } = await searchParams;
  if (!apercu) return null;
  const admin = await getCurrentAdmin();
  return admin && can(admin.role, "blog") ? getPagePreview(slug) : null;
}

// ─────────────── Collection ───────────────

async function CollectionPage({
  slug,
  locale,
  t,
  searchParams,
}: {
  slug: string;
  locale: Locale;
  t: Dictionary;
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const c = await getCollection(slug);
  if (!c) notFound();
  const name = localized(c, "name", locale);
  const description = localized(c, "description", locale);
  const content = localized(c, "content", locale);
  return (
    <>
    <CatalogueView
      locale={locale}
      t={t}
      filters={parseFilters(searchParams)}
      basePath={href(locale, `/${slug}`)}
      fixedCollection={slug}
      schema={{
        path: `/${slug}`,
        name,
        description,
        image: c.image,
        parent: c.parent ? { name: localized(c.parent, "name", locale), path: `/${c.parent.slug}` } : null,
        children: c.children.map((s) => ({ name: localized(s, "name", locale), path: `/${s.slug}` })),
      }}
      header={
        <div className={c.image ? "collection-hero has-image" : "collection-hero"}>
          <div>
            <p className="eyebrow">
              {c.parent ? (
                <Link href={href(locale, `/${c.parent.slug}`)}>{localized(c.parent, "name", locale)}</Link>
              ) : (
                <Link href={href(locale, "/catalogue")}>{t.catalogue.eyebrow}</Link>
              )}
            </p>
            <h1 className="mt-2 text-[clamp(38px,6vw,76px)] font-extrabold leading-[.98]">{name}.</h1>
            {description && <p className="muted mt-4 max-w-xl text-base">{description}</p>}
            {c.children.length > 0 && (
              <div className="sub-collections">
                {c.children.map((s) => (
                  <Link key={s.slug} href={href(locale, `/${s.slug}`)} className="chip">{localized(s, "name", locale)}</Link>
                ))}
              </div>
            )}
          </div>
          {c.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.image} alt={name} />
          )}
        </div>
      }
    />
    {content && (
      <section className="collection-content wrap">
        <RichText text={content} locale={locale} />
      </section>
    )}
    </>
  );
}

// ─────────────── Product ───────────────

async function ProductPage({ slug, locale, t }: { slug: string; locale: Locale; t: Dictionary }) {
  const site = await getSiteSettings();
  const p = await getProduct(slug);
  if (!p) notFound();
  const name = localized(p, "name", locale);
  const shortDesc = localized(p, "shortDesc", locale);
  const description = localized(p, "description", locale);
  const howToUse = localized(p, "howToUse", locale);
  const price = p.salePrice ?? p.price;

  const reviews = await getReviewSummary(p.id);
  const jsonLd = productSchema({ p, locale, base: siteUrl(), settings: site, reviews });

  return (
    <div className="wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />
      <div className="product-breadcrumb">
        <Link href={href(locale, "/catalogue")}>{t.product.back}</Link>
        <span>
          {p.collections[0] && (
            <>
              <Link href={href(locale, `/${p.collections[0].slug}`)} className="!font-normal !text-inherit hover:underline">
                {localized(p.collections[0], "name", locale)}
              </Link>
              {" / "}
            </>
          )}
          {name}
        </span>
      </div>

      <section className="product-layout pb-16">
        <ProductGallery images={p.images.map((i) => i.url)} alt={name} caption={p.volume ? `${t.product.volume} : ${p.volume}` : undefined} />
        <div className="detail-copy">
          {p.brand && (
            <p className="eyebrow">
              <Link href={`${href(locale, "/catalogue")}?brand=${p.brand.slug}`}>{p.brand.name}</Link>
            </p>
          )}
          <h1>
            {name}
            {p.volume && <span>{p.volume}</span>}
          </h1>
          <RatingLine summary={reviews} locale={locale} t={t.reviews} />
          <p className="detail-reference">
            {p.sku && <>{p.sku} · </>}
            {p.priceOnRequest ? null : p.stock > 0 ? (
              <span className="stock-ok inline-flex items-center gap-1.5">
                <StoreIcon name="check" size={16} /> {p.stock <= p.lowStockThreshold ? t.product.lowStock.replace("{n}", String(p.stock)) : t.product.inStock}
              </span>
            ) : (
              <span className="stock-ko">{t.product.outOfStock}</span>
            )}
          </p>
          {p.priceOnRequest ? (
            <p className="detail-price on-request">{t.product.priceOnRequest}</p>
          ) : (
            <p className={p.salePrice ? "detail-price sale" : "detail-price"}>
              {formatPrice(price, locale)}
              {p.salePrice && <del>{formatPrice(p.price, locale)}</del>}
            </p>
          )}
          {shortDesc && <p className="detail-short">{shortDesc}</p>}
          <BuyLine
            item={{
              productId: p.id,
              slug: p.slug,
              nameFr: p.nameFr,
              nameAr: p.nameAr,
              price: p.priceOnRequest ? 0 : price,
              image: p.image,
              // "Prix à confirmer": no stock check, the team confirms on the call (10 per order, as for every product)
              maxQuantity: p.priceOnRequest ? MAX_QTY : Math.min(p.stock, MAX_QTY),
              onRequest: p.priceOnRequest || undefined,
            }}
            labels={{ add: t.product.addToCart, outOfStock: t.product.outOfStock, quantity: t.product.quantity }}
          />
          {p.priceOnRequest ? <p className="price-confirm-note">{t.product.priceToConfirmNote}</p> : <p className="muted mt-4">{t.product.codNote}</p>}
          <a
            className="button whatsapp-button whatsapp-order"
            href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(`${t.product.whatsappMessage.replace("{name}", name)}\n${siteUrl()}${href(locale, `/${p.slug}`)}`)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden>
              <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3Z" />
            </svg>
            {t.product.whatsappOrder}
          </a>
          <Link className="detail-advice" href={href(locale, "/contact")}>
            {t.product.advice}
            <span>{t.product.adviceCta}</span>
          </Link>
          <div className="product-service">
            {t.product.services.map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="product-specs section">
        <div>
          <p className="eyebrow">{t.product.specsEyebrow}</p>
          <h2>
            {t.product.specsTitle[0]}
            <br />
            {t.product.specsTitle[1]}
          </h2>
        </div>
        <div>
          <dl>
            {p.brand && (
              <div>
                <dt>{t.product.brand}</dt>
                <dd>{p.brand.name}</dd>
              </div>
            )}
            {p.volume && (
              <div>
                <dt>{t.product.volume}</dt>
                <dd>{p.volume}</dd>
              </div>
            )}
            {p.sku && (
              <div>
                <dt>{t.product.reference}</dt>
                <dd dir="ltr">{p.sku}</dd>
              </div>
            )}
            {p.collections.length > 0 && (
              <div>
                <dt>{t.product.collections}</dt>
                <dd>
                  {p.collections.map((c, i) => (
                    <span key={c.id}>
                      {i > 0 && ", "}
                      <Link className="underline" href={href(locale, `/${c.slug}`)}>{localized(c, "name", locale)}</Link>
                    </span>
                  ))}
                </dd>
              </div>
            )}
          </dl>
          {description && (
            <div className="prose-block">
              <h3>{t.product.description}</h3>
              <RichText text={description} locale={locale} />
            </div>
          )}
          {howToUse && (
            <div className="prose-block">
              <h3>{t.product.howToUse}</h3>
              <RichText text={howToUse} locale={locale} />
            </div>
          )}
          {p.ingredients && (
            <div className="prose-block">
              <h3>{t.product.ingredients}</h3>
              <p className="muted" dir="ltr">{p.ingredients}</p>
            </div>
          )}
        </div>
      </section>

      <ProductReviews productId={p.id} summary={reviews} locale={locale} t={t.reviews} />

      <section className="product-faq section">
        <p className="eyebrow">{t.product.faqEyebrow}</p>
        <h2>{t.product.faqTitle}</h2>
        <div className="product-faq-list">
          {t.product.faq.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
        <Link className="button primary" href={href(locale, "/contact")}>{t.product.askAdvice} <span>↗</span></Link>
      </section>

      {p.related.length > 0 && (
        <section className="section">
          <div className="section-heading">
            <h2>{t.product.related}</h2>
            <Link className="text-link" href={href(locale, "/catalogue")}>{t.home.allCatalogue}</Link>
          </div>
          <ProductRail products={p.related} locale={locale} t={t} />
        </section>
      )}
    </div>
  );
}
