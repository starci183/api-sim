import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Test } from "@nestjs/testing"
import { defaultDataDir, StateFile } from "./state-file.adapter"

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: [StateFile] }).compile()
    return { file: moduleRef.get(StateFile), folder: await mkdtemp(join(tmpdir(), "sim-state-")) }
}

describe("StateFile", () => {
    it("tells a missing file from a corrupted one and reads back what it wrote", async () => {
        const { file, folder } = await build()

        expect(file.read(folder)).toEqual({ kind: "missing" })
        await writeFile(join(folder, "state.json"), "{ half", "utf8")
        expect(file.read(folder)).toMatchObject({ kind: "corrupted" })
        await file.write(folder, '{"a":1}')
        expect(file.read(folder)).toEqual({ kind: "read", value: { a: 1 } })
        await expect(readdir(folder)).resolves.toEqual(["state.json", "state.v2.json"])
        await rm(folder, { recursive: true })
    })

    it("puts the default folder at the repository root", () => {
        expect(defaultDataDir(__dirname)).toBe(join(__dirname, "../../../../..", ".sim"))
    })
})
