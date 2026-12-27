import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { mkdir } from "node:fs/promises"
import { env } from "../env"

export type Database = NodePgDatabase

const MIGRATIONS = { migrationsFolder: new URL("../../drizzle", import.meta.url).pathname }

/**
 * Postgres that runs within this process, for development and tests
 * @param directory where to keep the data, in memory if it's not set
 */
export async function createEmbeddedDb(directory?: string): Promise<Database> {
  const { PGlite } = await import("@electric-sql/pglite")
  const { drizzle } = await import("drizzle-orm/pglite")
  const { migrate } = await import("drizzle-orm/pglite/migrator")
  if (directory) await mkdir(directory, { recursive: true })
  const db = drizzle(new PGlite(directory))
  await migrate(db, MIGRATIONS)
  return db as unknown as Database // both have the same query api
}

async function connect(): Promise<Database> {
  if (env.DB_EMBEDDED) return createEmbeddedDb(`${env.DATA_DIR}/db`)
  const db = drizzle({
    connection: {
      host: env.DB_HOST,
      port: env.DB_PORT,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
      ssl: env.DB_SSL,
    },
  })
  try {
    await migrate(db, MIGRATIONS)
  } catch (e) {
    // everything that doesn't need an account still works
    console.error("Database is not available, signing in will not work:", e)
  }
  return db
}

// an embedded database can only be opened once, but modules are evaluated again with --hot
const shared = globalThis as { kutelabsDb?: Promise<Database> }
export const db = await (shared.kutelabsDb ??= connect())
