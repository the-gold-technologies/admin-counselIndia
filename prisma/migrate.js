/**
 * One command for every database change:  npm run db:migrate
 *
 * Runs each prisma/sql/*.sql file that has not run on this database yet, oldest first
 * (files are named YYYY-MM-DD_*.sql), and records it in the "_SqlMigration" table so it
 * never runs twice. Stops at the first file that fails; fix it and run the command again.
 *
 *   npm run db:migrate              apply everything that is pending
 *   npm run db:migrate -- --status  only list which files have / have not run
 *
 * Adding a database change later: drop a new dated .sql file into prisma/sql/. Nothing else.
 * Every file is written to be safe even if it has run before (IF NOT EXISTS, ON CONFLICT),
 * so a database that got some of them by hand earlier is fine too.
 */
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const { PrismaClient } = require("@prisma/client");

const SQL_DIR = path.join(__dirname, "sql");
const SCHEMA = path.join(__dirname, "schema.prisma");
const PRISMA_BIN = path.join(
  __dirname,
  "..",
  "node_modules",
  ".bin",
  process.platform === "win32" ? "prisma.cmd" : "prisma"
);

async function main() {
  const statusOnly = process.argv.includes("--status");
  const prisma = new PrismaClient();
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "_SqlMigration" (
        "name" TEXT PRIMARY KEY,
        "appliedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`);
    const done = new Set(
      (await prisma.$queryRawUnsafe(`SELECT "name" FROM "_SqlMigration"`)).map((r) => r.name)
    );
    const files = fs
      .readdirSync(SQL_DIR)
      .filter((f) => f.endsWith(".sql"))
      .sort();
    const pending = files.filter((f) => !done.has(f));

    for (const f of files) console.log(`${done.has(f) ? "  done   " : "  pending"}  ${f}`);
    if (statusOnly) return;
    if (!pending.length) {
      console.log("\nDatabase is up to date. Nothing to run.");
      return;
    }

    for (const f of pending) {
      console.log(`\n→ Running ${f}`);
      const run = spawnSync(
        PRISMA_BIN,
        ["db", "execute", "--file", path.join(SQL_DIR, f), "--schema", SCHEMA],
        { stdio: "inherit", env: process.env }
      );
      if (run.status !== 0) {
        console.error(`\n✗ ${f} failed. Nothing after it was run. Fix it and run again.`);
        process.exitCode = 1;
        return;
      }
      await prisma.$executeRawUnsafe(
        `INSERT INTO "_SqlMigration" ("name") VALUES ($1) ON CONFLICT ("name") DO NOTHING`,
        f
      );
      console.log(`✓ ${f}`);
    }
    console.log(`\n✅ ${pending.length} migration(s) applied.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
