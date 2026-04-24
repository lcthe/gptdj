import pg from "pg";
import { env } from "./config/env";

const { Pool } = pg;
const searchPath = `${env.DATABASE_SCHEMA},public`;

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  options: `-c search_path=${searchPath}`
});

export const getPool = () => pool;

export type DatabaseHealth = {
  ok: boolean;
  database: string;
  schema: string;
  searchPath: string;
  version?: string;
  error?: string;
};

export const checkDatabaseHealth = async (): Promise<DatabaseHealth> => {
  try {
    const result = await pool.query<{
      current_database: string;
      current_schema: string;
      search_path: string;
      version: string;
    }>(
      `SELECT current_database(), current_schema(), current_setting('search_path') AS search_path, version()`
    );

    const row = result.rows[0];

    return {
      ok: true,
      database: row.current_database,
      schema: row.current_schema,
      searchPath: row.search_path,
      version: row.version
    };
  } catch (error) {
    return {
      ok: false,
      database: new URL(env.DATABASE_URL).pathname.replace(/^\//, "") || "unknown",
      schema: env.DATABASE_SCHEMA,
      searchPath,
      error: error instanceof Error ? error.message : "Unknown database error"
    };
  }
};

export const closeDatabase = async () => {
  await pool.end();
};
