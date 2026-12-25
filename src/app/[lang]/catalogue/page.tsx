import { Suspense } from "react";
import type { Metadata } from "next";
import { getI18n } from "@/i18n/current";
import { href } from "@/lib/routes";
import { CatalogueView, GridSkeleton, parseFilters } from "@/components/store/catalogue-view";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  return {
    title: t.catalogue.title.join(" "),
    description: t.catalogue.text,
    alternates: { canonical: href(locale, "/catalogue"), languages: { "fr-MA": "/catalogue", "ar-MA": "/ar/catalogue" } },
  };
}

export default function CataloguePage({ searchParams }: PageProps<"/[lang]/catalogue">) {
  return (
    <Suspense fallback={<GridSkeleton />}>
      <Catalogue searchParams={searchParams} />
    </Suspense>
  );
}

async function Catalogue({ searchParams }: Pick<PageProps<"/[lang]/catalogue">, "searchParams">) {
  const { locale, t } = await getI18n();
  const filters = parseFilters(await searchParams);
  return (
    <CatalogueView
      locale={locale}
      t={t}
      filters={filters}
      basePath={href(locale, "/catalogue")}
      schema={{ path: "/catalogue", name: t.nav.allProducts, description: t.catalogue.text }}
      header={
        <div className="section-heading">
          <div>
            <p className="eyebrow">{t.catalogue.eyebrow}</p>
            <h1>
              {t.catalogue.title[0]}
              <br />
              {t.catalogue.title[1]}
            </h1>
          </div>
          <p>{t.catalogue.text}</p>
        </div>
      }
    />
  );
}
