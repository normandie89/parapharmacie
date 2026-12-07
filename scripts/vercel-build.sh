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

# Migrations + starter data, with retries (the database allows few connections).
sh scripts/migrate.sh
npx next build
