// Finds the PostgreSQL connection string among the variables created by Vercel's
// database integrations (Prisma Postgres, Neon, Supabase…), with or without a custom prefix.
const PREFERRED = ["DATABASE_URL", "POSTGRES_PRISMA_URL", "POSTGRES_URL", "DATABASE_URL_UNPOOLED", "POSTGRES_URL_NON_POOLING"];

/** @param {Record<string, string | undefined>} env */
export function findDatabaseUrl(env) {
  const usable = (v) => typeof v === "string" && /^postgres(ql)?:\/\//.test(v);
  for (const suffix of PREFERRED) {
    const names = Object.keys(env).filter((k) => k === suffix || k.endsWith(`_${suffix}`));
    const name = names.find((k) => usable(env[k]));
    if (name) return { name, value: env[name] };
  }
  return null;
}
