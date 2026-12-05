#!/bin/sh
# Applies pending database migrations. The migration user only allows a few connections:
# when they are all taken ("too many connections"), wait and try again.
n=1
until npx prisma migrate deploy; do
  if [ $n -ge 6 ]; then echo "ERROR: database migrations failed $n times."; exit 1; fi
  echo "Migrations failed (attempt $n/6), retrying in $((n * 15))s..."
  sleep $((n * 15))
  n=$((n + 1))
done
