import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/fr";
import type { ReviewSummary } from "@/lib/reviews";
import { formatDate } from "@/lib/utils";
import { ReviewForm } from "./review-form";

const STAR = "M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z";

/** Five stars filled to `value` (0–5), e.g. 4.5 shows four and a half. */
export function Stars({ value, size = 18, label }: { value: number; size?: number; label?: string }) {
  const row = (
    <span className="stars-row">
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 24 24" width={size} height={size} aria-hidden>
          <path d={STAR} />
        </svg>
      ))}
    </span>
  );
  return (
    <span className="stars" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {row}
      <span className="stars-fill" style={{ width: `${(Math.max(0, Math.min(5, value)) / 5) * 100}%` }}>{row}</span>
    </span>
  );
}

/** Small "★★★★½ 4,5 · 12 avis" line under the product title, linking to the reviews. */
export function RatingLine({ summary, locale, t }: { summary: ReviewSummary; locale: Locale; t: Dictionary["reviews"] }) {
  if (!summary.count) return null;
  const avg = summary.average.toLocaleString(locale === "ar" ? "ar-MA" : "fr-MA");
  return (
    <a href="#avis" className="rating-line">
      <Stars value={summary.average} size={16} label={`${avg} ${t.outOf}`} />
      <b>{avg}</b>
      <span>{t.basedOn.replace("{n}", String(summary.count))}</span>
    </a>
  );
}

export function ProductReviews({
  productId,
  summary,
  locale,
  t,
}: {
  productId: string;
  summary: ReviewSummary;
  locale: Locale;
  t: Dictionary["reviews"];
}) {
  const avg = summary.average.toLocaleString(locale === "ar" ? "ar-MA" : "fr-MA");
  return (
    <section id="avis" className="product-reviews section">
      <div className="reviews-side">
        <h2>{t.title}</h2>
        {summary.count > 0 ? (
          <div className="reviews-score">
            <p className="reviews-average">
              <b>{avg}</b> <span>{t.outOf}</span>
            </p>
            <Stars value={summary.average} size={22} label={`${avg} ${t.outOf}`} />
            <p className="muted">{t.basedOn.replace("{n}", String(summary.count))}</p>
            <ul className="reviews-bars">
              {summary.breakdown.map((b) => (
                <li key={b.stars}>
                  <span>{b.stars}★</span>
                  <span className="bar"><span style={{ width: `${(b.count / summary.count) * 100}%` }} /></span>
                  <span>{b.count}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="muted reviews-none">{t.none}</p>
        )}
        <ReviewForm productId={productId} locale={locale} t={t} />
      </div>
      {summary.latest.length > 0 && (
        <ol className="reviews-list">
          {summary.latest.map((r) => (
            <li key={r.id}>
              <div className="review-head">
                <span className="review-avatar" aria-hidden>{r.name.trim().charAt(0).toUpperCase()}</span>
                <div>
                  <b>{r.name}</b>
                  <span className="muted">
                    {r.city ? `${r.city} · ` : ""}
                    <time dateTime={r.createdAt.toISOString()}>{formatDate(r.createdAt, false, locale)}</time>
                  </span>
                </div>
                {r.verified && <span className="review-verified">✓ {t.verified}</span>}
              </div>
              <Stars value={r.rating} size={16} label={t.stars.replace("{n}", String(r.rating))} />
              <p className="review-text">{r.comment}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
