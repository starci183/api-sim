import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Test } from "@nestjs/testing"
import { builder } from "@starci/jest-preset"
import { simulationOptionsBase } from "@tests/fixtures/builders/simulation.builder"
import { pngBytes } from "@tests/fixtures/builders/world.builder"
import { ShopPictureFiles } from "./shop-picture.adapter"
import { ShopPicturesService } from "./shop-picture.service"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import type { SimulationOptions } from "./simulation.options"

const PNG = { type: "image/png", bytes: pngBytes() } as const
const UNKNOWN = "0".repeat(32)

const build = async (dataDir: string | null) => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            ShopPicturesService,
            ShopPictureFiles,
            { provide: SIMULATION_OPTIONS, useValue: builder<SimulationOptions>(simulationOptionsBase)({ dataDir }) },
        ],
    }).compile()
    return moduleRef.get(ShopPicturesService)
}

describe("ShopPicturesService", () => {
    let folder: string

    beforeEach(async () => {
        folder = await mkdtemp(join(tmpdir(), "sim-pictures-"))
    })

    afterEach(() => rm(folder, { recursive: true }))

    it("keeps a picture once, in memory or in the folder, where a new start finds it", async () => {
        const memory = await build(null)
        const first = await build(folder)
        const id = await first.keep(PNG)
        await first.keep(PNG)

        await expect(memory.find(await memory.keep(PNG))).resolves.toEqual(PNG)
        await expect(readdir(join(folder, "pictures"))).resolves.toEqual([id])
        await expect((await build(folder)).find(id)).resolves.toEqual(PNG)
    })

    it("answers nothing for an unknown id or one that is a path", async () => {
        const pictures = await build(folder)
        await writeFile(join(folder, "state.v2.json"), "{}", "utf8")

        await expect(pictures.find(UNKNOWN)).resolves.toBeNull()
        await expect(pictures.find("../state.v2.json")).resolves.toBeNull()
    })

    it("does not serve a page somebody put into the folder", async () => {
        const pictures = await build(folder)
        await pictures.keep(PNG)
        await writeFile(join(folder, "pictures", UNKNOWN), "<script>alert(1)</script>", "utf8")

        await expect(pictures.find(UNKNOWN)).resolves.toBeNull()
    })

    it("removes what nothing names, but not one kept a moment ago that nothing names yet", async () => {
        const pictures = await build(folder)
        const id = await pictures.keep(PNG)

        await pictures.prune(() => false)
        await expect(pictures.find(id)).resolves.toEqual(PNG)
        await pictures.prune(() => true)
        await pictures.prune(() => false)

        await expect(pictures.find(id)).resolves.toBeNull()
    })
})
