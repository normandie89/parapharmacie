import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { db } from "./db";

/**
 * Abuse protection: counts events per key (visitor IP, phone number, login name) in the
 * database, so the limit holds across all server instances.
 */

/** Adds one to the counter and returns the new count for the current window. */
export async function hit(key: string, windowSeconds: number): Promise<number> {
  // One statement, so two requests at the same time can't both start a new window. UTC_TIMESTAMP:
  // dates are stored in UTC whatever the server's time zone.
  await db.$executeRaw`
    INSERT INTO \`RateLimit\` (\`key\`, \`count\`, \`resetAt\`)
    VALUES (${key}, 1, UTC_TIMESTAMP(3) + INTERVAL ${windowSeconds} SECOND)
    ON DUPLICATE KEY UPDATE
      \`count\` = IF(\`resetAt\` < UTC_TIMESTAMP(3), 1, \`count\` + 1),
      \`resetAt\` = IF(\`resetAt\` < UTC_TIMESTAMP(3), UTC_TIMESTAMP(3) + INTERVAL ${windowSeconds} SECOND, \`resetAt\`)`;
  const row = await db.rateLimit.findUnique({ where: { key }, select: { count: true } });
  // Housekeeping: now and then, remove expired counters
  if (Math.random() < 0.02) db.rateLimit.deleteMany({ where: { resetAt: { lt: new Date() } } }).catch(() => {});
  return row?.count ?? 1;
}

/** Current count without adding to it (0 when expired or unknown). */
export async function peek(key: string): Promise<number> {
  const row = await db.rateLimit.findUnique({ where: { key } });
  return row && row.resetAt > new Date() ? row.count : 0;
}

export async function clear(key: string) {
  await db.rateLimit.deleteMany({ where: { key } });
}

/**
 * Visitor IP. Vercel and most reverse proxies (Hostinger, Nginx) set x-real-ip; otherwise the
 * address added last to x-forwarded-for, which is the one written by our own proxy.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  const real = h.get("x-real-ip")?.trim();
  if (real) return real;
  const fwd = h.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean);
  return fwd?.at(-1) ?? "unknown";
}

/** Keys are hashed so the table holds no IP address, phone number or login name in clear. */
export function keyOf(...parts: string[]) {
  return createHash("sha256").update(parts.join("|")).digest("hex").slice(0, 40);
}
