import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";
import { env } from "./config/env";

const { Pool } = pg;

type MigrationFile = {
  version: string;
  filename: string;
  absolutePath: string;
};

const migrationsDir = path.resolve(process.cwd(), "sql", "migrations");
const schema = env.DATABASE_SCHEMA;

const createAdminPool = () =>
  new Pool({
    connectionString: env.DATABASE_URL
  });

const ensureSchemaAndMigrationsTable = async (pool: pg.Pool) => {
  await pool.query(`CREATE SCHEMA IF NOT EXISTS "${schema}"`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS "${schema}".schema_migrations (
      version VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
};

const getMigrationFiles = async (): Promise<MigrationFile[]> => {
  const entries = await readdir(migrationsDir, { withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".sql"))
    .map((entry) => ({
      version: entry.name.replace(/\.sql$/, ""),
      filename: entry.name,
      absolutePath: path.join(migrationsDir, entry.name)
    }))
    .sort((a, b) => a.filename.localeCompare(b.filename));
};

const getAppliedMigrationVersions = async (pool: pg.Pool) => {
  const result = await pool.query<{ version: string }>(
    `SELECT version FROM "${schema}".schema_migrations ORDER BY version ASC`
  );

  return new Set(result.rows.map((row) => row.version));
};

const applyMigration = async (pool: pg.Pool, migration: MigrationFile) => {
  const sql = await readFile(migration.absolutePath, "utf-8");
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query(`SET search_path TO "${schema}", public`);
    await client.query(sql);
    await client.query(
      `INSERT INTO "${schema}".schema_migrations (version) VALUES ($1) ON CONFLICT (version) DO NOTHING`,
      [migration.version]
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const printStatus = async (pool: pg.Pool) => {
  const files = await getMigrationFiles();
  const applied = await getAppliedMigrationVersions(pool);

  if (files.length === 0) {
    console.log("No migration files found.");
    return;
  }

  for (const migration of files) {
    const status = applied.has(migration.version) ? "applied" : "pending";
    console.log(`${status.padEnd(8)} ${migration.filename}`);
  }
};

const runUp = async (pool: pg.Pool) => {
  const files = await getMigrationFiles();
  const applied = await getAppliedMigrationVersions(pool);
  const pending = files.filter((migration) => !applied.has(migration.version));

  if (pending.length === 0) {
    console.log(`Schema "${schema}" is up to date.`);
    return;
  }

  for (const migration of pending) {
    console.log(`Applying ${migration.filename} ...`);
    await applyMigration(pool, migration);
    console.log(`Applied ${migration.filename}`);
  }
};

const main = async () => {
  const command = process.argv[2] || "up";
  const pool = createAdminPool();

  try {
    await ensureSchemaAndMigrationsTable(pool);

    if (command === "status") {
      await printStatus(pool);
      return;
    }

    if (command === "up") {
      await runUp(pool);
      return;
    }

    throw new Error(`Unsupported migration command: ${command}`);
  } finally {
    await pool.end();
  }
};

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
