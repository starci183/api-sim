import { existsSync, readFileSync } from "node:fs"
import { mkdir, rename, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { Injectable } from "@nestjs/common"

/** The file of this release. */
const STATE_FILE = "state.v2.json"
/** The file of the releases that knew one shop. */
const ONE_SHOP_FILE = "state.json"

/** What reading the saved file found. */
export type StateRead =
    | { readonly kind: "missing" }
    | { readonly kind: "corrupted"; readonly cause: unknown }
    | { readonly kind: "read"; readonly value: unknown }

/** The `.sim` folder of the repository `from` lies in (the folder holding `hfs.json`), else beside `from`. */
export const defaultDataDir = (from: string): string => {
    let folder = from
    while (!existsSync(join(folder, "hfs.json")) && dirname(folder) !== folder) folder = dirname(folder)
    return join(existsSync(join(folder, "hfs.json")) ? folder : from, ".sim")
}

@Injectable()
/**
 * The one file the state is saved to: read once at boot, replaced atomically at every save. The file of the releases
 * before shops is read when there is no newer one, and never written: going back to such a release finds its own data.
 */
export class StateFile {
    /** Reads and parses the newest file in `folder`. */
    read(folder: string): StateRead {
        const path = [STATE_FILE, ONE_SHOP_FILE].map((name) => join(folder, name)).find((each) => existsSync(each))
        if (path === undefined) return { kind: "missing" }
        try {
            const value: unknown = JSON.parse(readFileSync(path, "utf8"))
            return { kind: "read", value }
        } catch (cause) {
            return { kind: "corrupted", cause }
        }
    }

    /** Writes beside the file and renames over it, so a stop in the middle leaves the old state whole. */
    async write(folder: string, text: string): Promise<void> {
        const path = join(folder, STATE_FILE)
        await mkdir(folder, { recursive: true })
        await writeFile(`${path}.tmp`, text, "utf8")
        await rename(`${path}.tmp`, path)
    }
}
