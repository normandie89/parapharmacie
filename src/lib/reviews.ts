import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "./db";
import { TAGS } from "./cache-tags";

/** How many approved reviews the product page shows (the schema uses the first 5 of them). */
export const REVIEWS_SHOWN = 10;

export type ReviewSummary = Awaited<ReturnType<typeof getReviewSummary>>;

/** Approved reviews of a product: count, average, stars breakdown and the latest ones. */
export async function getReviewSummary(productId: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.reviews);
  const where = { productId, status: "APPROVED" as const };
  const [groups, latest] = await Promise.all([
    db.review.groupBy({ by: ["rating"], where, _count: { _all: true } }),
    db.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: REVIEWS_SHOWN,
      select: { id: true, name: true, city: true, rating: true, comment: true, verified: true, createdAt: true },
    }),
  ]);
  const breakdown = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: groups.find((g) => g.rating === stars)?._count._all ?? 0,
  }));
  const count = breakdown.reduce((n, b) => n + b.count, 0);
  const average = count ? breakdown.reduce((n, b) => n + b.stars * b.count, 0) / count : 0;
  return { count, average: Math.round(average * 10) / 10, breakdown, latest };
}
