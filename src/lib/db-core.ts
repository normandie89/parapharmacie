import { PrismaClient } from "@prisma/client";
import { mysqlUrl } from "./database-url.mjs";

/**
 * Database address used by the running site: the MySQL database (see database-url.mjs).
 * Each server instance keeps a few connections open; shared hosting limits them per user.
 */
function runtimeUrl(): string | undefined {
  const raw = mysqlUrl(process.env);
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    if (!url.searchParams.has("connection_limit")) url.searchParams.set("connection_limit", "5");
    return url.toString();
  } catch {
    return raw;
  }
}

const datasourceUrl = runtimeUrl();

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = globalForPrisma.prisma ?? new PrismaClient(datasourceUrl ? { datasourceUrl } : undefined);
globalForPrisma.prisma = prisma;
