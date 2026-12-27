import Link from "next/link";
import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/fr";
import { PRODUCTS_PER_PAGE, getBrands, getCollections, hasPricedProducts, searchProducts, type ProductFilters, type SortOption } from "@/lib/store";
import { href } from "@/lib/routes";
import { cn, localized } from "@/lib/utils";
import { ProductGrid } from "./product-card";
import { SortSelect } from "./sort-select";
import { CollectionIcon, EspaceIcon } from "@/components/collection-icon";
import { CollectionNavScroll } from "./collection-nav-scroll";
import { ESPACES, espaceName } from "@/lib/espaces";
import { getSiteSettings } from "@/lib/site-settings";
import { siteUrl } from "@/lib/seo";
import { collectionSchema, jsonLdString } from "@/lib/product-schema";

/** What the page is, for its schema.org graph (the products come from the grid itself). */
export type ListingSchema = Omit<Parameters<typeof collectionSchema>[0], "locale" | "base" | "settings" | "products" | "total" | "offset">;

const SORTS: SortOption[] = ["featured", "newest", "price-asc", "price-desc", "name"];

export function parseFilters(sp: Record<string, string | string[] | undefined>): ProductFilters {
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 100) : undefined);
  const sort = str(sp.sort) as SortOption | undefined;
  return {
    q: str(sp.q),
    collection: str(sp.collection),
    brand: str(sp.brand),
    sort: sort && SORTS.includes(sort) ? sort : undefined,
    page: Math.min(500, Math.max(1, Math.floor(Number(sp.page)) || 1)),
  };
}

/**
 * Product listing used by /catalogue and by every collection page (x.com/{collection}).
 * `basePath` is the page URL; `fixedCollection` hides the collection filter on collection pages.
 */
export async function CatalogueView({
  locale,
  t,
  filters,
  basePath,
  fixedCollection,
  header,
  schema,
}: {
  locale: Locale;
  t: Dictionary;
  filters: ProductFilters;
  basePath: string;
  fixedCollection?: string;
  header: ReactNode;
  schema?: ListingSchema;
}) {
  const effective = { ...filters, collection: fixedCollection ?? filters.collection };
  const [{ products, total, pageCount }, collections, brands, settings, priced] = await Promise.all([
    searchProducts(effective),
    getCollections(),
    getBrands(),
    getSiteSettings(),
    hasPricedProducts(),
  ]);
  const sorts = priced ? SORTS : SORTS.filter((s) => s !== "price-asc" && s !== "price-desc");
  const page = filters.page ?? 1;
  const jsonLd = schema
    ? collectionSchema({ ...schema, locale, base: siteUrl(), settings, products, total, offset: (page - 1) * PRODUCTS_PER_PAGE })
    : null;
  const url = (patch: Partial<Record<keyof ProductFilters, string | number | undefined>>) => {
    const merged: Record<string, string | number | undefined> = {
      q: filters.q,
      collection: fixedCollection ? undefined : filters.collection,
      brand: filters.brand,
      sort: filters.sort,
      ...patch,
    };
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(merged)) if (v !== undefined && v !== "" && !(k === "page" && v === 1)) params.set(k, String(v));
    const qs = params.toString();
    return `${basePath}${qs ? `?${qs}` : ""}`;
  };
  const roots = collections.filter((c) => !c.parentId);
  const isActive = (c: { id: string; slug: string }) =>
    effective.collection === c.slug || collections.some((s) => s.parentId === c.id && s.slug === effective.collection);
  // Collection links keep the search and the brand
  const withQuery = (path: string) => {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.brand) params.set("brand", filters.brand);
    if (filters.sort) params.set("sort", filters.sort);
    const qs = params.toString();
    return qs ? `${path}?${qs}` : path;
  };

  return (
    <section className="catalogue section wrap">
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />}
      {header}

      {roots.length > 0 && (
        <nav className="collection-nav" aria-label={t.nav.collections}>
          <div className="collection-espace">
            <span className="collection-espace-label">{t.nav.all}</span>
            <div className="collection-espace-icons">
              <Link href={href(locale, "/catalogue")} className={cn("collection-pill", !effective.collection && "selected")} aria-current={!effective.collection ? "page" : undefined} aria-label={t.nav.allProducts} data-tip={t.nav.allProducts}>
                <CollectionIcon name="cross" size={22} />
              </Link>
            </div>
          </div>
          {ESPACES.map((e) => {
            const list = roots.filter((c) => c.espace === e);
            if (list.length === 0) return null;
            return (
              <div key={e} className="collection-espace" role="group" aria-label={espaceName(e, locale)}>
                <span className="collection-espace-label"><EspaceIcon espace={e} size={16} /> {espaceName(e, locale)}</span>
                <div className="collection-espace-icons">
                  {list.map((c) => {
                    const active = isActive(c);
                    return (
                      <Link key={c.id} href={href(locale, `/${c.slug}`)} className={cn("collection-pill", active && "selected")} aria-current={active ? "page" : undefined} aria-label={localized(c, "name", locale)} data-tip={localized(c, "name", locale)}>
                        <CollectionIcon name={c.icon} size={22} />
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <CollectionNavScroll />
        </nav>
      )}


      <form id="catalogue-form" action={basePath} method="get">
        <div className="catalogue-toolbar" id="search">
          <label className="search">
            <span aria-hidden>⌕</span>
            <input name="q" type="search" defaultValue={filters.q} placeholder={t.catalogue.searchPlaceholder} aria-label={t.nav.search} />
          </label>
          {filters.brand && <input type="hidden" name="brand" value={filters.brand} />}
          <button type="submit" className="button primary">{t.nav.search}</button>
        </div>
        {/* Phones and tablets: the filters stay folded behind a button so the products come first.
            A checkbox without a name does the folding (works without JavaScript, never sent with the form). */}
        <input type="checkbox" id="filters-switch" className="filters-switch sr-only" />
        <label htmlFor="filters-switch" className="filters-toggle">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M4 6h16M7 12h10M10 18h4" />
          </svg>
          {t.catalogue.filters}
          {filters.brand && <span className="filters-badge">1</span>}
          <span className="filters-chevron" aria-hidden />
        </label>
        <div className="catalogue-layout">
          <aside className="filters" aria-label={t.catalogue.filters}>
            <div className="filter-heading">
              <h2>{t.catalogue.refine}</h2>
              <Link className="text-link" href={basePath}>{t.catalogue.clear}</Link>
            </div>
            {/* Collections grouped by espace, like the menu: clicking opens the collection page */}
            <div className="filter-group">
              <p className="filter-label">{t.catalogue.collection}</p>
              <Link
                href={withQuery(href(locale, "/catalogue"))}
                className={cn("filter-link", !effective.collection && "selected")}
                aria-current={!effective.collection ? "page" : undefined}
              >
                <span className="filter-icon"><CollectionIcon name="cross" size={18} /></span>
                <span className="filter-name">{t.catalogue.allCollections}</span>
              </Link>
              {ESPACES.map((e) => {
                const list = roots.filter((c) => c.espace === e);
                if (list.length === 0) return null;
                const hasActive = list.some((c) => isActive(c));
                return (
                  <details key={e} className="filter-espace" open={hasActive}>
                    <summary>
                      <EspaceIcon espace={e} size={18} />
                      {espaceName(e, locale)}
                    </summary>
                    <div className="filter-espace-list">
                      {list.map((c) => {
                        const active = isActive(c);
                        const children = collections.filter((s) => s.parentId === c.id);
                        return (
                          <div key={c.id}>
                            <Link
                              href={withQuery(href(locale, `/${c.slug}`))}
                              className={cn("filter-link", active && "selected")}
                              aria-current={effective.collection === c.slug ? "page" : undefined}
                            >
                              <span className="filter-icon"><CollectionIcon name={c.icon} size={18} /></span>
                              <span className="filter-name">{localized(c, "name", locale)}</span>
                              <span className="filter-count">{c._count.products}</span>
                            </Link>
                            {children.length > 0 && (
                              <div className="filter-children">
                                {children.map((s) => (
                                  <Link key={s.id} href={withQuery(href(locale, `/${s.slug}`))} className={cn(effective.collection === s.slug && "selected")}>
                                    {localized(s, "name", locale)}
                                  </Link>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </details>
                );
              })}
            </div>
            {brands.length > 0 && (
              <div className="filter-group">
                <p className="filter-label">{t.catalogue.brand}</p>
                <div className="filter-chips">
                  <Link href={url({ brand: undefined, page: undefined })} className={cn("chip", !filters.brand && "selected")}>{t.catalogue.allBrands}</Link>
                  {brands.map((b) => (
                    <Link key={b.id} href={url({ brand: filters.brand === b.slug ? undefined : b.slug, page: undefined })} className={cn("chip", filters.brand === b.slug && "selected")}>
                      {b.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>

          <div className="catalogue-results">
            <div className="results-bar">
              <p>{total} {t.catalogue.results}</p>
              <label className="flex items-center gap-2 text-sm">
                {t.catalogue.sortBy}
                <SortSelect name="sort" defaultValue={filters.sort ?? "featured"} form="catalogue-form" options={sorts.map((s) => ({ value: s, label: t.catalogue.sort[s] }))} />
              </label>
            </div>
            {products.length === 0 ? (
              <div className="empty-box">{t.catalogue.empty}</div>
            ) : (
              <ProductGrid products={products} locale={locale} t={t} />
            )}
            {pageCount > 1 && (
              <nav className="pagination" aria-label="Pagination">
                {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
                  <Link key={p} href={url({ page: p })} className={p === page ? "selected" : ""} aria-current={p === page ? "page" : undefined}>
                    {p}
                  </Link>
                ))}
              </nav>
            )}
          </div>
        </div>
      </form>
    </section>
  );
}

export function GridSkeleton() {
  return (
    <div className="wrap section grid grid-cols-2 gap-4 sm:grid-cols-4">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="aspect-[3/4] animate-pulse rounded-3xl bg-white" />
      ))}
    </div>
  );
}

