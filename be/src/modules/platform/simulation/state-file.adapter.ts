import { existsSync, readFileSync } from "node:fs"
import { mkdir, rename, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { Injectable } from "@nestjs/common"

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
/** The one file the state is saved to: read once at boot, replaced atomically at every save. */
export class StateFile {
    /** Reads and parses the file in `folder`. */
    read(folder: string): StateRead {
        const path = this.pathIn(folder)
        if (!existsSync(path)) return { kind: "missing" }
        try {
            const value: unknown = JSON.parse(readFileSync(path, "utf8"))
            return { kind: "read", value }
        } catch (cause) {
            return { kind: "corrupted", cause }
        }
    }

    /** Writes beside the file and renames over it, so a stop in the middle leaves the old state whole. */
    async write(folder: string, text: string): Promise<void> {
        const path = this.pathIn(folder)
        await mkdir(folder, { recursive: true })
        await writeFile(`${path}.tmp`, text, "utf8")
        await rename(`${path}.tmp`, path)
    }

    private pathIn(folder: string): string {
        return join(folder, "state.json")
    }
}
