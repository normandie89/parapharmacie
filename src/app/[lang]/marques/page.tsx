import Link from "next/link";
import type { Metadata } from "next";
import { getI18n } from "@/i18n/current";
import { getBrands } from "@/lib/store";
import { href } from "@/lib/routes";
import { localized } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();
  const names = (await getBrands()).map((b) => b.name);
  const list = names.length > 4 ? `${names.slice(0, 4).join(", ")}…` : names.join(", ");
  return {
    title: t.brands.title.replace(/\.$/, ""),
    description: t.brands.metaDescription.replace("{brands}", list).replace("….", "…"),
    alternates: { canonical: href(locale, "/marques"), languages: { "fr-MA": "/marques", "ar-MA": "/ar/marques" } },
  };
}

export default async function BrandsPage() {
  const { locale, t } = await getI18n();
  const brands = await getBrands();
  return (
    <section className="section wrap">
      <div className="section-heading">
        <div>
          <p className="eyebrow">{t.brands.eyebrow}</p>
          <h1 className="mt-2 text-[clamp(38px,6vw,76px)] font-extrabold leading-[.98]">{t.brands.title}</h1>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {brands.map((b) => {
          const description = localized(b, "description", locale);
          return (
            <Link key={b.id} href={`${href(locale, "/catalogue")}?brand=${b.slug}`} className="product-card p-6">
              <div className="mb-4 flex h-20 items-center">
                {b.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={b.logo} alt={b.name} className="max-h-full max-w-[70%] object-contain" />
                ) : (
                  <span className="text-2xl font-extrabold">{b.name}</span>
                )}
              </div>
              <h2 className="text-lg font-bold">{b.name}</h2>
              {description && <p className="muted mt-1 line-clamp-3">{description}</p>}
              <span className="text-link mt-4 w-fit">{t.brands.products} ↗</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
