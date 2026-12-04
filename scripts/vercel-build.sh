#!/bin/sh
# Build on Vercel: database migrations + starter data + Next.js build.
set -e
eval "$(node scripts/find-database-url.mjs)"
if [ -z "$DATABASE_URL" ]; then
  echo "ERROR: no database URL found for this deployment (environment: ${VERCEL_ENV:-unknown})."
  echo "Database-related variables visible to the build (names only):"
  NAMES=$(env | cut -d= -f1 | grep -iE "postgres|database|prisma|^pg|_pg|storage|neon|supabase" || true)
  if [ -n "$NAMES" ]; then echo "$NAMES" | sed 's/^/  - /'; else echo "  (none: the database is not connected to this environment)"; fi
  echo "Fix: Vercel > Storage > your database > Connect Project, tick Production AND Preview,"
  echo "or add DATABASE_URL in Settings > Environment Variables for the '${VERCEL_ENV:-current}' environment."
  exit 1
fi
npx prisma generate

# The database allows few connections for migrations: when another deployment is
# migrating at the same time ("too many connections"), wait and try again.
retry() {
  n=1
  until "$@"; do
    if [ $n -ge 5 ]; then echo "ERROR: '$*' failed $n times."; return 1; fi
    echo "'$*' failed (attempt $n/5), retrying in $((n * 20))s..."
    sleep $((n * 20))
    n=$((n + 1))
  done
}
retry npx prisma migrate deploy
retry npx prisma db seed
npx next build
