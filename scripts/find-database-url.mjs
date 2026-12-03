// Prints `export DATABASE_URL=...` when the database URL exists under another name
// (Vercel database integrations, with or without a custom prefix). Prints nothing otherwise.
import { findDatabaseUrl } from "../src/lib/database-url.mjs";

if (!process.env.DATABASE_URL) {
  const found = findDatabaseUrl(process.env);
  if (found) {
    console.error(`Using database URL from ${found.name}`);
    console.log(`export DATABASE_URL='${found.value.replace(/'/g, "'\\''")}'`);
  }
}
