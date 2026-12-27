import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/fr";
import type { ProductCardData } from "@/lib/store";
import { href } from "@/lib/routes";
import { formatPrice, localized } from "@/lib/utils";
import { QuickAdd, Rail } from "./header-client";
import { MAX_QTY } from "@/lib/cart-limits";

export function ProductCard({ product, locale, t }: { product: ProductCardData; locale: Locale; t: Dictionary }) {
  const name = localized(product, "name", locale);
  const url = href(locale, `/${product.slug}`);
  const price = product.salePrice ?? product.price;
  return (
    <article className="product-card">
      <Link href={url} className="product-image">
        {product.volume && <span className="image-tag">{product.volume}</span>}
        {!product.volume && product.isNew && <span className="image-tag new">{t.product.new}</span>}
        {product.salePrice && !product.priceOnRequest && (
          <span className="image-tag sale">-{Math.round((1 - product.salePrice / product.price) * 100)}%</span>
        )}
        {product.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.image} alt={name} loading="lazy" />
        ) : (
          <span className="text-5xl text-slate-300">+</span>
        )}
        <span className="image-arrow" aria-hidden>↗</span>
        {product.stock === 0 && !product.priceOnRequest && <span className="sold-out">{t.product.outOfStock}</span>}
      </Link>
      <div className="card-copy">
        {product.brand && (
          <p className="product-brand">
            <Link href={`${href(locale, "/catalogue")}?brand=${product.brand.slug}`}>{product.brand.name}</Link>
          </p>
        )}
        <h3><Link href={url}>{name}</Link></h3>
        {product.volume && <p className="product-meta">{product.volume}</p>}
        <div className="product-price">
          {product.priceOnRequest ? (
            <span className="price on-request">{t.product.priceOnRequest}</span>
          ) : (
            <span className={product.salePrice ? "price sale" : "price"}>
              {formatPrice(price, locale)}
              {product.salePrice && <del>{formatPrice(product.price, locale)}</del>}
            </span>
          )}
          <QuickAdd
            label={`${t.product.addToCart} — ${name}`}
            item={{
              productId: product.id,
              slug: product.slug,
              nameFr: product.nameFr,
              nameAr: product.nameAr,
              price: product.priceOnRequest ? 0 : price,
              image: product.image,
              // 10 per product per order (checked again on the server); "prix à confirmer" has no stock check
              maxQuantity: product.priceOnRequest ? MAX_QTY : Math.min(product.stock, MAX_QTY),
              onRequest: product.priceOnRequest || undefined,
            }}
          />
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products, locale, t, wide }: { products: ProductCardData[]; locale: Locale; t: Dictionary; wide?: boolean }) {
  return (
    <div className={wide ? "product-grid wide" : "product-grid"}>
      {products.map((p) => (
        <ProductCard key={p.id} product={p} locale={locale} t={t} />
      ))}
    </div>
  );
}

export function ProductRail({ products, locale, t, compact }: { products: ProductCardData[]; locale: Locale; t: Dictionary; compact?: boolean }) {
  return (
    <Rail labels={{ previous: t.home.previous, next: t.home.next }} compact={compact}>
      {products.map((p) => (
        <ProductCard key={p.id} product={p} locale={locale} t={t} />
      ))}
    </Rail>
  );
}
