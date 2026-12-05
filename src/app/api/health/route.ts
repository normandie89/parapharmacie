// Diagnostic page: /api/health
// Visitors only see whether the site works. Signed-in admins see which settings exist and the
// database details (never secret values).
import { prisma } from "@/lib/db-core";
import { findDatabaseUrl } from "@/lib/database-url.mjs";

import { connection } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";

const hide = (text: string) =>
  text
    .replace(/(postgres(ql)?|prisma\+postgres):\/\/[^\s"']+/gi, "$1://***")
    .replace(/api_key=[^\s&"']+/gi, "api_key=***");

export async function GET() {
  await connection(); // always run at request time
  const admin = await getCurrentAdmin().catch(() => null);
  if (!admin) {
    let ok = true;
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      ok = false;
    }
    return Response.json({ ok }, { status: ok ? 200 : 503, headers: { "cache-control": "no-store" } });
  }
  const dbUrl = process.env.DATABASE_URL || findDatabaseUrl(process.env)?.value || "";
  const report: Record<string, unknown> = {
    time: new Date().toISOString(),
    environment: process.env.VERCEL_ENV ?? "local",
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
    settings: {
      database_url: dbUrl ? `${dbUrl.split("://")[0]}://…` : "MISSING",
      database_variable: process.env.DATABASE_URL ? "DATABASE_URL" : (findDatabaseUrl(process.env)?.name ?? "none"),
      auth_secret: process.env.AUTH_SECRET ? "set" : "not set (using fallback)",
      site_url: process.env.SITE_URL || "not set (using Vercel address)",
      blob_storage: process.env.BLOB_READ_WRITE_TOKEN ? "set" : "NOT SET (image uploads will fail on Vercel)",
    },
  };
  try {
    const [admins, collections, products, orders] = await Promise.all([
      prisma.adminUser.count(),
      prisma.collection.count(),
      prisma.product.count(),
      prisma.order.count(),
    ]);
    report.database = { ok: true, admins, collections, products, orders };
  } catch (e) {
    report.database = { ok: false, error: hide(e instanceof Error ? e.message : String(e)).slice(0, 1500) };
  }
  return Response.json(report, { headers: { "cache-control": "no-store" } });
}
