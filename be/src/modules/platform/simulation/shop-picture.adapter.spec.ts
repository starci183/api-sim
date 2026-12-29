import { mkdtemp, readdir, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Test } from "@nestjs/testing"
import { ShopPictureFiles } from "./shop-picture.adapter"

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: [ShopPictureFiles] }).compile()
    return { files: moduleRef.get(ShopPictureFiles), folder: await mkdtemp(join(tmpdir(), "sim-files-")) }
}

describe("ShopPictureFiles", () => {
    it("reads back what it wrote, leaves nothing half written, and lists and removes", async () => {
        const { files, folder } = await build()

        await expect(files.list(folder)).resolves.toEqual([])
        await expect(files.read(folder, "one")).resolves.toBeNull()
        await files.write(folder, "one", Buffer.from("bytes"))

        await expect(files.read(folder, "one")).resolves.toEqual(Buffer.from("bytes"))
        await expect(readdir(join(folder, "pictures"))).resolves.toEqual(["one"])
        await expect(files.list(folder)).resolves.toEqual(["one"])
        await files.remove(folder, "one")
        await files.remove(folder, "one")
        await expect(files.list(folder)).resolves.toEqual([])
        await rm(folder, { recursive: true })
    })

    it("does not hide a failure other than a missing file", async () => {
        const { files, folder } = await build()
        await files.write(folder, "one", Buffer.from("bytes"))

        await expect(files.read(folder, ".")).rejects.toHaveProperty("code")
        await rm(folder, { recursive: true })
    })
})
