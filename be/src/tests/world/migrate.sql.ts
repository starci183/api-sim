import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { Client } from "pg"
import { eachInOrder } from "@modules/platform/primitives"
import worldSql from "../fixtures/world-sql/world-sql.json"

const DATABASE_FILES = join(__dirname, "../../../../db")
const MIGRATIONS = join(DATABASE_FILES, "migrations/core")

/** Where the migrate step writes. */
export interface MigrateOptions {
    /** The connection string of the slot's database, as its superuser. */
    readonly url: string
}

/** Prepares the empty database of a run as a deployment does: the app role, the bootstrap, then every migration in order. */
export const migrateCore = async ({ url }: MigrateOptions): Promise<void> => {
    const migrations = readdirSync(MIGRATIONS)
        .toSorted((first, second) => first.localeCompare(second, "en"))
        .map((name) => join(MIGRATIONS, name))
    const client = new Client({ connectionString: url })
    await client.connect()
    try {
        // The role the grants name: a deployed database gets it from `starci app db bootstrap`, so no migration makes it.
        await client.query(worldSql["core-bootstrap.sql"])
        await eachInOrder([join(DATABASE_FILES, "bootstrap.sql"), ...migrations], async (file) => {
            await client.query(readFileSync(file, "utf8"))
        })
    } finally {
        await client.end()
    }
}
