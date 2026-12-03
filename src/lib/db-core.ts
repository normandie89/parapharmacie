import { PrismaClient } from "@prisma/client";

// Same fallback names as scripts/vercel-build.sh (Vercel database integrations)
const datasourceUrl =
  process.env.DATABASE_URL ?? process.env.POSTGRES_PRISMA_URL ?? process.env.POSTGRES_URL ?? process.env.DATABASE_URL_UNPOOLED;

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = globalForPrisma.prisma ?? new PrismaClient(datasourceUrl ? { datasourceUrl } : undefined);
globalForPrisma.prisma = prisma;
