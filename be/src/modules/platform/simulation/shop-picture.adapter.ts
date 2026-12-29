import { mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { Injectable } from "@nestjs/common"
import { isRecord } from "@modules/platform/primitives"

const FOLDER = "pictures"

/** The bytes of a kept picture, or null when there is no such file. */
export type PictureBytes = Buffer | null

const isMissing = (error: unknown): boolean => isRecord(error) && (error.code === "ENOENT" || error.code === "ENOTDIR")

@Injectable()
/** The folder of pictures beside the saved state, one file for each, named by its id and nothing else. */
export class ShopPictureFiles {
    /** The bytes of one picture. */
    async read(folder: string, id: string): Promise<PictureBytes> {
        try {
            return await readFile(join(folder, FOLDER, id))
        } catch (error) {
            if (isMissing(error)) return null
            throw error
        }
    }

    /** Writes beside the file and renames, so a stop in the middle leaves no half picture. */
    async write(folder: string, id: string, bytes: Buffer): Promise<void> {
        const path = join(folder, FOLDER, id)
        await mkdir(join(folder, FOLDER), { recursive: true })
        await writeFile(`${path}.tmp`, bytes)
        await rename(`${path}.tmp`, path)
    }

    /** The ids of every kept picture. */
    async list(folder: string): Promise<Array<string>> {
        try {
            return await readdir(join(folder, FOLDER))
        } catch (error) {
            if (isMissing(error)) return []
            throw error
        }
    }

    /** Removes one; a picture that is gone already is fine. */
    async remove(folder: string, id: string): Promise<void> {
        await rm(join(folder, FOLDER, id), { force: true })
    }
}
