// One-time copy of all the data from the former PostgreSQL database (Prisma Postgres) into the
// MySQL database. Run by scripts/migrate.sh after the migrations and before the seed.
//
// - Runs only when COPY_SOURCE_URL is set and the copy was not done yet (Setting
//   "migration:fromPostgres" in MySQL). Afterwards it never runs again, so orders received on
//   MySQL are never touched.
// - Everything happens in one transaction: the MySQL tables are emptied (the copy may be
//   retried after a failure), filled, counted against the source, and only then committed. On any
//   error nothing is kept, the build stops and the live site keeps running on its current version.
// - The PostgreSQL database is only read, never changed.
import { PrismaClient } from "@prisma/client";
import pg from "pg";

const FLAG = "migration:fromPostgres";

// "timestamp without time zone" columns hold UTC times (Prisma's convention): read them as UTC.
pg.types.setTypeParser(1114, (v: string) => new Date(`${v.replace(" ", "T")}Z`));

/** Tables in the order they are filled (foreign key checks are off during the copy anyway). */
const MODELS = [
  "AdminUser", "Brand", "Collection", "Product", "ProductImage", "Review", "BlogCategory", "BlogPost",
  "Order", "OrderItem", "OrderStatusHistory", "BlockedPhone", "FormSubmission", "Setting", "AuditLog",
  "Redirect", "Page",
] as const;
/** Links between products and collections / blog articles (Prisma's implicit tables, columns A and B). */
const LINKS = ["_CollectionToProduct", "_BlogPostToProduct"] as const;
const BATCH = 200;

type Row = Record<string, unknown>;

async function main() {
  const sourceUrl = process.env.COPY_SOURCE_URL;
  if (!sourceUrl) return;
  const mysql = new PrismaClient();
  try {
    const done = await mysql.setting.findUnique({ where: { key: FLAG } });
    if (done) {
      await reportLateRows(sourceUrl, new Date(done.value));
      return;
    }
    const source = new pg.Client({ connectionString: sourceUrl, connectionTimeoutMillis: 20_000 });
    await source.connect();
    const data: Record<string, Row[]> = {};
    try {
      const tables = new Set(
        (await source.query<{ table_name: string }>(
          "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'",
        )).rows.map((r) => r.table_name),
      );
      for (const t of [...MODELS, ...LINKS]) {
        data[t] = tables.has(t) ? (await source.query<Row>(`SELECT * FROM "${t}"`)).rows : [];
      }
    } finally {
      await source.end();
    }
    console.log("Copy from PostgreSQL: read", MODELS.map((t) => `${t} ${data[t].length}`).join(", "));

    await mysql.$transaction(
      async (tx) => {
        await tx.$executeRawUnsafe("SET FOREIGN_KEY_CHECKS = 0");
        for (const t of [...LINKS, ...MODELS, "RateLimit"]) await tx.$executeRawUnsafe(`DELETE FROM \`${t}\``);
        for (const t of MODELS) {
          const delegate = (tx as unknown as Record<string, { createMany(a: { data: Row[] }): Promise<unknown> }>)[
            t[0].toLowerCase() + t.slice(1)
          ];
          for (let i = 0; i < data[t].length; i += BATCH) await delegate.createMany({ data: data[t].slice(i, i + BATCH) });
        }
        for (const t of LINKS) {
          const rows = data[t];
          for (let i = 0; i < rows.length; i += BATCH) {
            const part = rows.slice(i, i + BATCH);
            await tx.$executeRawUnsafe(
              `INSERT INTO \`${t}\` (\`A\`, \`B\`) VALUES ${part.map(() => "(?, ?)").join(", ")}`,
              ...part.flatMap((r) => [r.A, r.B]),
            );
          }
        }
        await tx.$executeRawUnsafe("SET FOREIGN_KEY_CHECKS = 1");
        // Check: every table has exactly the rows of the source
        for (const t of [...MODELS, ...LINKS]) {
          const [{ n }] = await tx.$queryRawUnsafe<{ n: bigint }[]>(`SELECT COUNT(*) AS n FROM \`${t}\``);
          if (Number(n) !== data[t].length) throw new Error(`${t}: ${n} rows in MySQL, ${data[t].length} in PostgreSQL`);
        }
        await tx.setting.create({ data: { key: FLAG, value: new Date().toISOString() } });
      },
      { timeout: 10 * 60_000, maxWait: 60_000 },
    );
    const orders = data.Order.length;
    const last = data.Order.reduce((m, o) => Math.max(m, Number(o.number)), 0);
    console.log(`Copy from PostgreSQL: done and checked (${orders} orders, last n°${last}).`);
  } finally {
    await mysql.$disconnect();
  }
}

/**
 * After the copy: lists what the former database received after it (an order placed during the
 * few minutes of the switch), so it can be added by hand. Read only; a failure here never blocks.
 */
async function reportLateRows(sourceUrl: string, since: Date) {
  const source = new pg.Client({ connectionString: sourceUrl, connectionTimeoutMillis: 10_000 });
  try {
    await source.connect();
    const late: string[] = [];
    for (const t of ["Order", "FormSubmission", "Review"]) {
      const { rows } = await source.query<Row>(`SELECT * FROM "${t}" WHERE "createdAt" > $1 ORDER BY "createdAt"`, [since]);
      for (const r of rows) late.push(t === "Order" ? `order n°${r.number}` : `${t} ${r.id}`);
    }
    console.log(
      late.length
        ? `WARNING: the former PostgreSQL database received ${late.length} item(s) after the copy: ${late.join("; ")}`
        : "Copy from PostgreSQL: already done; nothing new in the former database since.",
    );
  } catch {
    console.log("Copy from PostgreSQL: already done (former database not reachable for the late check).");
  } finally {
    await source.end().catch(() => {});
  }
}

main().catch((e) => {
  console.error("ERROR: copy from PostgreSQL failed, nothing was kept:", e instanceof Error ? e.message : e);
  process.exit(1);
});
