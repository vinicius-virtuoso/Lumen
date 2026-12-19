import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { seedDemoData } from "./seed";
import * as schema from "./schema";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const pool = new Pool({ connectionString: url });
  try {
    await seedDemoData(drizzle(pool, { schema }));
    console.log("demo data seeded");
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
