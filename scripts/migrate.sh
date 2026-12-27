#!/bin/sh
# Applies pending database migrations, copies the data of the former PostgreSQL database once,
# then the starter data. When the database is busy ("too many connections"), wait and try again.

# MySQL address from MYSQL_DATABASE / MYSQL_USER / MYSQL_PASSWORD (see src/lib/database-url.mjs)
eval "$(node scripts/db-env.mjs)"
case "$DATABASE_URL" in
  mysql://*) ;;
  *)
    echo "ERROR: no MySQL database configured."
    echo "Set MYSQL_DATABASE, MYSQL_USER and MYSQL_PASSWORD in the hosting's environment variables."
    exit 1
    ;;
esac

n=1
until npx prisma migrate deploy; do
  if [ $n -ge 6 ]; then echo "ERROR: database migrations failed $n times."; exit 1; fi
  echo "Migrations failed (attempt $n/6), retrying in $((n * 15))s..."
  sleep $((n * 15))
  n=$((n + 1))
done

# One-time copy from the former PostgreSQL database (does nothing once done, or without COPY_SOURCE_URL).
# No retry: on failure nothing is kept and the build stops, the live site stays as it is.
npx tsx scripts/copy-from-postgres.ts || exit 1

# Starter data (admin account only when none exists, collections, one-time imports).
# Every step is idempotent, so it is safe on every deploy.
n=1
until npx prisma db seed; do
  if [ $n -ge 5 ]; then echo "ERROR: seed failed $n times."; exit 1; fi
  echo "Seed failed (attempt $n/5), retrying in $((n * 20))s..."
  sleep $((n * 20))
  n=$((n + 1))
done
