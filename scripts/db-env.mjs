// Prints the shell lines that set the database addresses for the build (see scripts/migrate.sh):
//   DATABASE_URL     the MySQL database, used by prisma migrate / db seed
//   COPY_SOURCE_URL  the former PostgreSQL database, read once by copy-from-postgres.ts
import { mysqlUrl, postgresUrl } from "../src/lib/database-url.mjs";

const quote = (v) => `'${v.replace(/'/g, "'\\''")}'`;
const target = mysqlUrl(process.env);
const source = postgresUrl(process.env);
if (target) console.log(`export DATABASE_URL=${quote(target)}`);
if (source) console.log(`export COPY_SOURCE_URL=${quote(source.value)}`);
