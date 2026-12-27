// Database addresses.
//
// The site's database is MySQL (Hostinger). It is set either with MYSQL_DATABASE, MYSQL_USER and
// MYSQL_PASSWORD (+ optional MYSQL_HOST, MYSQL_PORT), or with a mysql:// DATABASE_URL.
//
// The former PostgreSQL database (Prisma Postgres, through Vercel) is only read once, to copy its
// data into MySQL: see scripts/copy-from-postgres.ts.

/** @param {Record<string, string | undefined>} env */
export function mysqlUrl(env) {
  const { MYSQL_DATABASE: name, MYSQL_USER: user, MYSQL_PASSWORD: password } = env;
  if (name && user && password) {
    const host = env.MYSQL_HOST || "127.0.0.1"; // not "localhost": it can resolve to IPv6 (::1)
    const port = env.MYSQL_PORT || "3306";
    return `mysql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${port}/${encodeURIComponent(name)}`;
  }
  const url = env.DATABASE_URL;
  if (!url || !/^mysql:\/\//.test(url)) return undefined;
  // Hostinger: "localhost" can resolve to IPv6 (::1), which the database user may not be allowed from
  return url.replace(/@localhost(?=[:/])/, "@127.0.0.1");
}

const POSTGRES = ["DATABASE_URL", "POSTGRES_PRISMA_URL", "POSTGRES_URL", "DATABASE_URL_UNPOOLED", "POSTGRES_URL_NON_POOLING", "DATABASE_URL_POOLED"];

/** Former PostgreSQL database, if its address is still set (direct address preferred). */
/** @param {Record<string, string | undefined>} env */
export function postgresUrl(env) {
  const usable = (v) => typeof v === "string" && /^postgres(ql)?:\/\//.test(v);
  for (const suffix of POSTGRES) {
    const name = Object.keys(env).find((k) => (k === suffix || k.endsWith(`_${suffix}`)) && usable(env[k]));
    if (name) return { name, value: env[name] };
  }
  return null;
}
