#!/bin/sh
# Build on Vercel: database migrations + starter data + Next.js build.
# Accepts the variable names the Vercel database integrations create.
set -e
if [ -z "$DATABASE_URL" ]; then
  DATABASE_URL="${POSTGRES_PRISMA_URL:-${POSTGRES_URL:-$DATABASE_URL_UNPOOLED}}"
  export DATABASE_URL
fi
if [ -z "$DATABASE_URL" ]; then
  echo "ERROR: no database URL found. In Vercel, connect the database to this project for the"
  echo "Production AND Preview environments (Storage tab), or add DATABASE_URL in Settings > Environment Variables."
  exit 1
fi
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npx next build
