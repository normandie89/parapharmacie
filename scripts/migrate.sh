#!/bin/sh
# Applies pending database migrations, then the starter data. The migration user only allows a few connections:
# when they are all taken ("too many connections"), wait and try again.
n=1
until npx prisma migrate deploy; do
  if [ $n -ge 6 ]; then echo "ERROR: database migrations failed $n times."; exit 1; fi
  echo "Migrations failed (attempt $n/6), retrying in $((n * 15))s..."
  sleep $((n * 15))
  n=$((n + 1))
done

# Starter data (admin account only when none exists, collections, one-time imports).
# Every step is idempotent, so it is safe on every deploy.
n=1
until npx prisma db seed; do
  if [ $n -ge 5 ]; then echo "ERROR: seed failed $n times."; exit 1; fi
  echo "Seed failed (attempt $n/5), retrying in $((n * 20))s..."
  sleep $((n * 20))
  n=$((n + 1))
done
