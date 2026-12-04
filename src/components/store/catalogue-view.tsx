import Link from "next/link";
import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/fr";
import { getBrands, getCollections, searchProducts, type ProductFilters, type SortOption } from "@/lib/store";
import { href } from "@/lib/routes";
import { cn, localized } from "@/lib/utils";
import { ProductGrid } from "./product-card";
import { CollectionIcon, EspaceIcon } from "@/components/collection-icon";
import { ESPACES, espaceName } from "@/lib/espaces";

const SORTS: SortOption[] = ["featured", "newest", "price-asc", "price-desc", "name"];

export function parseFilters(sp: Record<string, string | string[] | undefined>): ProductFilters {
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 100) : undefined);
  const sort = str(sp.sort) as SortOption | undefined;
  return {
    q: str(sp.q),
    collection: str(sp.collection),
    brand: str(sp.brand),
    sort: sort && SORTS.includes(sort) ? sort : undefined,
    page: Math.max(1, Number(sp.page) || 1),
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
}: {
  locale: Locale;
  t: Dictionary;
  filters: ProductFilters;
  basePath: string;
  fixedCollection?: string;
  header: ReactNode;
}) {
  const effective = { ...filters, collection: fixedCollection ?? filters.collection };
  const [{ products, total, pageCount }, collections, brands] = await Promise.all([
    searchProducts(effective),
    getCollections(),
    getBrands(),
  ]);
  const page = filters.page ?? 1;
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

  return (
    <section className="catalogue section wrap">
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
                    const active = effective.collection === c.slug || collections.some((s) => s.parentId === c.id && s.slug === effective.collection);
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
        </nav>
      )}

      {brands.length > 0 && (
        <nav className="brand-directory" aria-label={t.catalogue.byBrand}>
          <p>{t.catalogue.byBrand}</p>
          {brands.map((b) => (
            <Link key={b.id} href={url({ brand: filters.brand === b.slug ? undefined : b.slug, page: undefined })} className={cn("chip", filters.brand === b.slug && "selected")}>
              {b.name}
            </Link>
          ))}
        </nav>
      )}

      <form id="catalogue-form" action={basePath} method="get">
        <div className="catalogue-toolbar" id="search">
          <label className="search">
            <span aria-hidden>⌕</span>
            <input name="q" type="search" defaultValue={filters.q} placeholder={t.catalogue.searchPlaceholder} aria-label={t.nav.search} />
          </label>
          <button type="submit" className="button primary">{t.nav.search}</button>
        </div>
        <div className="catalogue-layout">
          <aside className="filters" aria-label={t.catalogue.filters}>
            <div className="filter-heading">
              <h2>{t.catalogue.refine}</h2>
              <Link className="text-link" href={basePath}>{t.catalogue.clear}</Link>
            </div>
            {!fixedCollection && (
              <label className="field">
                <span>{t.catalogue.collection}</span>
                <select name="collection" defaultValue={filters.collection ?? ""}>
                  <option value="">{t.catalogue.allCollections}</option>
                  {roots.map((c) => (
                    <optgroup key={c.id} label={localized(c, "name", locale)}>
                      <option value={c.slug}>{localized(c, "name", locale)}</option>
                      {collections
                        .filter((s) => s.parentId === c.id)
                        .map((s) => (
                          <option key={s.id} value={s.slug}>— {localized(s, "name", locale)}</option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </label>
            )}
            <label className="field">
              <span>{t.catalogue.brand}</span>
              <select name="brand" defaultValue={filters.brand ?? ""}>
                <option value="">{t.catalogue.allBrands}</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.slug}>{b.name}</option>
                ))}
              </select>
            </label>
            <button type="submit" className="button primary justify-center">{t.catalogue.apply}</button>
          </aside>

          <div className="catalogue-results">
            <div className="results-bar">
              <p>{total} {t.catalogue.results}</p>
              <label className="flex items-center gap-2 text-sm">
                {t.catalogue.sortBy}
                <select name="sort" defaultValue={filters.sort ?? "featured"} form="catalogue-form">
                  {SORTS.map((s) => (
                    <option key={s} value={s}>{t.catalogue.sort[s]}</option>
                  ))}
                </select>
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

