import { PrismaClient } from "@prisma/client";
import { findDatabaseUrl } from "./database-url.mjs";

/**
 * Database address used by the running site.
 *
 * - DATABASE_URL is the direct connection, used by migrations (prisma migrate deploy). Its user
 *   only allows a few connections at a time.
 * - When the database also offers a pooled address (Prisma Postgres: DATABASE_URL_POOLED), the
 *   site uses it, so visitors never take the connections migrations need.
 * - Each server instance keeps few connections open (1 on Vercel, where many instances run).
 */
function runtimeUrl(): string | undefined {
  const env = process.env;
  const usable = (v: string | undefined) => (v && /^postgres(ql)?:\/\//.test(v) ? v : undefined);
  const pooledName = Object.keys(env).find((k) => (k === "DATABASE_URL_POOLED" || k.endsWith("_DATABASE_URL_POOLED")) && usable(env[k]));
  const pooled = pooledName ? env[pooledName] : undefined;
  const raw = pooled || env.DATABASE_URL || findDatabaseUrl(env)?.value;
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    if (!url.searchParams.has("connection_limit")) url.searchParams.set("connection_limit", env.VERCEL ? "1" : "5");
    // Poolers do not keep prepared statements between requests
    if (pooled && !url.searchParams.has("pgbouncer")) url.searchParams.set("pgbouncer", "true");
    return url.toString();
  } catch {
    return raw;
  }
}

const datasourceUrl = runtimeUrl();

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = globalForPrisma.prisma ?? new PrismaClient(datasourceUrl ? { datasourceUrl } : undefined);
globalForPrisma.prisma = prisma;
