import { PrismaClient } from "@prisma/client";

// Single Prisma client for the whole server process (also used by proxy.ts).
// Import `db` from "@/lib/db" in pages and actions.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();
globalForPrisma.prisma = prisma;
