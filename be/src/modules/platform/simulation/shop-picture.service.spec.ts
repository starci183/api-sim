import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Test } from "@nestjs/testing"
import { builder, mock } from "@starci/jest-preset"
import { simulationOptionsBase } from "@tests/fixtures/builders/simulation.builder"
import { pngBytes } from "@tests/fixtures/builders/world.builder"
import { RandomHexService } from "./random-hex.service"
import { ShopPictureFiles } from "./shop-picture.adapter"
import { ShopPicturesService } from "./shop-picture.service"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import type { SimulationOptions } from "./simulation.options"

const PNG = { type: "image/png", bytes: pngBytes() } as const
const UNKNOWN = "0".repeat(32)

const build = async (dataDir: string | null) => {
    const hex = mock<RandomHexService>()
    let given = 0
    hex.of.mockImplementation((length) => {
        given += 1
        return given.toString(16).padStart(length, "a")
    })
    const moduleRef = await Test.createTestingModule({
        providers: [
            ShopPicturesService,
            ShopPictureFiles,
            { provide: RandomHexService, useValue: hex },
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

    it("keeps a picture in memory or in the folder, where a new start finds it", async () => {
        const memory = await build(null)
        const first = await build(folder)
        const id = await first.keep(PNG)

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

    it("gives the same picture another id each time, and takes an id that was given before", async () => {
        const pictures = await build(null)
        const ids = [await pictures.keep(PNG), await pictures.keep(PNG)]

        expect(new Set(ids).size).toBe(2)
        for (const id of ids) expect(id).toMatch(/^[0-9a-f]{32}$/)
        await expect(pictures.keep(PNG, UNKNOWN)).resolves.toBe(UNKNOWN)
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
