import { PrismaClient } from "@prisma/client";
import { findDatabaseUrl } from "./database-url.mjs";

// DATABASE_URL, or the variable a Vercel database integration created (see database-url.mjs)
const datasourceUrl = process.env.DATABASE_URL || findDatabaseUrl(process.env)?.value;

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = globalForPrisma.prisma ?? new PrismaClient(datasourceUrl ? { datasourceUrl } : undefined);
globalForPrisma.prisma = prisma;
