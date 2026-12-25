import type { Locale } from "@/i18n/config";
import { site } from "@/config/site";
import type { getProduct } from "./store";
import type { ReviewSummary } from "./reviews";
import type { SiteSettings } from "./site-settings";
import { href } from "./routes";
import { localized } from "./utils";

type Product = NonNullable<Awaited<ReturnType<typeof getProduct>>>;

/** Reviews put in the schema: the latest ones, all of them visible on the page. */
const SCHEMA_REVIEWS = 5;

const abs = (base: string, url: string) => (/^https?:\/\//.test(url) ? url : `${base}${url.startsWith("/") ? "" : "/"}${url}`);

/** Text typed in the admin (## titles, **bold**, [links](/x), lists) as plain text for Google. */
function plain(text: string | null | undefined, max = 5000) {
  if (!text) return undefined;
  const out = text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(#{1,4}|>|-|\d+\.)\s+/gm, "")
    .replace(/\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return out ? out.slice(0, max) : undefined;
}

/** The shop and the website: the same nodes, with the same @id, on every page that has a schema. */
function shopNodes(base: string, locale: Locale, settings: SiteSettings) {
  const lang = locale === "ar" ? "ar-MA" : "fr-MA";
  const home = `${base}${href(locale, "/")}`;
  const ids = { org: `${base}/#organization`, site: `${base}/#website` };
  const organization = {
    "@type": ["Organization", "OnlineStore"],
    "@id": ids.org,
    name: site.name,
    url: base,
    logo: { "@type": "ImageObject", url: `${base}/apple-icon.png` },
    telephone: settings.phone || undefined,
    email: settings.email || undefined,
    address: settings.address ? { "@type": "PostalAddress", streetAddress: settings.address, addressCountry: "MA" } : undefined,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: settings.phone || undefined,
      availableLanguage: ["fr", "ar"],
      areaServed: "MA",
    },
  };

  const website = { "@type": "WebSite", "@id": ids.site, url: home, name: site.name, inLanguage: lang, publisher: { "@id": ids.org } };

  return [organization, website] as const;
}

/**
 * schema.org graph of a product page, built only from what the page shows.
 * - Organization, WebSite, ItemPage and BreadcrumbList: always.
 * - Product: when Google accepts it, i.e. the product has a price or at least one approved review.
 *   ("Prix à confirmer" products without reviews would only produce errors in Search Console.)
 * - Offer: only with a real price (never 0 or a made-up price); delivery and returns only once set in Paramètres.
 * - AggregateRating and Review: only from approved reviews, the same ones the page displays.
 */
export function productSchema({
  p,
  locale,
  base,
  settings,
  reviews,
}: {
  p: Product;
  locale: Locale;
  base: string; // https://all-para.ma
  settings: SiteSettings;
  reviews: ReviewSummary;
}) {
  const lang = locale === "ar" ? "ar-MA" : "fr-MA";
  const name = localized(p, "name", locale);
  const url = `${base}${href(locale, `/${p.slug}`)}`;
  const home = `${base}${href(locale, "/")}`;
  const ids = {
    org: `${base}/#organization`,
    site: `${base}/#website`,
    page: `${url}#page`,
    crumbs: `${url}#breadcrumb`,
    product: `${url}#product`,
  };
  const category = p.collections[0];

  const [organization, website] = shopNodes(base, locale, settings);

  const crumbs = [
    { name: locale === "ar" ? "الرئيسية" : "Accueil", item: home },
    ...(category ? [{ name: localized(category, "name", locale), item: `${base}${href(locale, `/${category.slug}`)}` }] : []),
    { name },
  ];
  const breadcrumb = {
    "@type": "BreadcrumbList",
    "@id": ids.crumbs,
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, ...(c.item && { item: c.item }) })),
  };

  const hasPrice = !p.priceOnRequest && (p.salePrice ?? p.price) > 0;
  const hasReviews = reviews.count > 0;
  const withProduct = hasPrice || hasReviews;

  let offer: Record<string, unknown> | undefined;
  if (hasPrice) {
    const fee = settings.deliveryFee;
    offer = {
      "@type": "Offer",
      url,
      priceCurrency: "MAD",
      price: (p.salePrice ?? p.price).toFixed(2),
      availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@id": ids.org },
      ...(fee !== "" && {
        shippingDetails: {
          "@type": "OfferShippingDetails",
          shippingRate: { "@type": "MonetaryAmount", value: Number(fee).toFixed(2), currency: "MAD" },
          shippingDestination: { "@type": "DefinedRegion", addressCountry: "MA" },
          deliveryTime: {
            "@type": "ShippingDeliveryTime",
            handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
            transitTime: { "@type": "QuantitativeValue", minValue: settings.deliveryDaysMin, maxValue: settings.deliveryDaysMax, unitCode: "DAY" },
          },
        },
      }),
      ...(settings.returnFees !== "" && {
        hasMerchantReturnPolicy: settings.returnDays > 0
          ? {
              "@type": "MerchantReturnPolicy",
              applicableCountry: "MA",
              returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
              merchantReturnDays: settings.returnDays,
              returnMethod: "https://schema.org/ReturnByMail",
              returnFees: settings.returnFees === "free" ? "https://schema.org/FreeReturn" : "https://schema.org/ReturnFeesCustomerResponsibility",
            }
          : { "@type": "MerchantReturnPolicy", applicableCountry: "MA", returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted" },
      }),
    };
  }

  const product = withProduct
    ? {
        "@type": "Product",
        "@id": ids.product,
        name,
        url,
        image: p.images.map((i) => abs(base, i.url)),
        description: plain(localized(p, "shortDesc", locale)) ?? plain(localized(p, "description", locale)),
        sku: p.sku ?? undefined,
        brand: p.brand ? { "@type": "Brand", name: p.brand.name } : undefined,
        category: category ? localized(category, "name", locale) : undefined,
        size: p.volume ?? undefined,
        offers: offer,
        ...(hasReviews && {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: reviews.average.toFixed(1),
            reviewCount: reviews.count,
            bestRating: 5,
            worstRating: 1,
          },
          review: reviews.latest.slice(0, SCHEMA_REVIEWS).map((r) => ({
            "@type": "Review",
            author: { "@type": "Person", name: r.name },
            datePublished: r.createdAt.toISOString().slice(0, 10),
            reviewBody: r.comment,
            reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
          })),
        }),
      }
    : undefined;

  const page = {
    "@type": "ItemPage",
    "@id": ids.page,
    url,
    name,
    inLanguage: lang,
    isPartOf: { "@id": ids.site },
    breadcrumb: { "@id": ids.crumbs },
    ...(p.images[0] && { primaryImageOfPage: { "@type": "ImageObject", url: abs(base, p.images[0].url) } }),
    ...(product && { mainEntity: { "@id": ids.product } }),
  };

  return {
    "@context": "https://schema.org",
    "@graph": [organization, website, page, breadcrumb, ...(product ? [product] : [])],
  };
}

/** JSON for a <script type="application/ld+json">, safe to put in the page. */
export function jsonLdString(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

type ListedProduct = { slug: string; nameFr: string; nameAr: string; image: string | null };

/**
 * schema.org graph of a collection page or of /catalogue, built from what the page shows:
 * Organization, WebSite, CollectionPage and BreadcrumbList always; the image, the sub-collections
 * and the ItemList of the products in the grid only when the page has them.
 */
export function collectionSchema({
  locale,
  base,
  settings,
  path,
  name,
  description,
  image,
  parent,
  children = [],
  products,
  total,
  offset,
}: {
  locale: Locale;
  base: string;
  settings: SiteSettings;
  path: string; // "/aide-a-la-marche" or "/catalogue", without the language prefix
  name: string;
  description?: string | null;
  image?: string | null;
  parent?: { name: string; path: string } | null;
  children?: { name: string; path: string }[];
  products: ListedProduct[];
  total: number; // products in the current view, all pages together
  offset: number; // position of the first product shown, minus one (page 2 starts at 24)
}) {
  const lang = locale === "ar" ? "ar-MA" : "fr-MA";
  const url = `${base}${href(locale, path)}`;
  const home = `${base}${href(locale, "/")}`;
  const ids = { site: `${base}/#website`, page: `${url}#page`, crumbs: `${url}#breadcrumb`, list: `${url}#products` };
  const [organization, website] = shopNodes(base, locale, settings);

  const crumbs = [
    { name: locale === "ar" ? "الرئيسية" : "Accueil", item: home },
    ...(parent ? [{ name: parent.name, item: `${base}${href(locale, parent.path)}` }] : []),
    { name },
  ];
  const breadcrumb = {
    "@type": "BreadcrumbList",
    "@id": ids.crumbs,
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, ...(c.item && { item: c.item }) })),
  };

  const list = products.length
    ? {
        "@type": "ItemList",
        "@id": ids.list,
        numberOfItems: total,
        itemListOrder: "https://schema.org/ItemListOrderAscending",
        itemListElement: products.map((p, i) => ({
          "@type": "ListItem",
          position: offset + i + 1,
          url: `${base}${href(locale, `/${p.slug}`)}`,
          name: localized(p, "name", locale),
          ...(p.image && { image: abs(base, p.image) }),
        })),
      }
    : undefined;

  const page = {
    "@type": "CollectionPage",
    "@id": ids.page,
    url,
    name,
    description: plain(description, 1000),
    inLanguage: lang,
    isPartOf: { "@id": ids.site },
    about: { "@type": "Thing", name },
    breadcrumb: { "@id": ids.crumbs },
    ...(image && { primaryImageOfPage: { "@type": "ImageObject", url: abs(base, image) } }),
    ...(children.length && {
      hasPart: children.map((c) => ({ "@type": "CollectionPage", url: `${base}${href(locale, c.path)}`, name: c.name })),
    }),
    ...(list && { mainEntity: { "@id": ids.list } }),
  };

  return { "@context": "https://schema.org", "@graph": [organization, website, page, breadcrumb, ...(list ? [list] : [])] };
}
