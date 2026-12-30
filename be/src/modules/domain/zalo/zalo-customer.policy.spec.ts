import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { ZALO_MESSAGES } from "./messages/zalo.messages"
import { ZALO_VENDOR } from "./zalo-vendor.policy"

const SUBJECT: unique symbol = Symbol("zalo.customer.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ZALO_VENDOR }, ...simulationProviders(ZALO_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof ZALO_VENDOR>(SUBJECT))
}

/** One member of an answer. */
const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

const write = (sim: SimulationHarness, message: object) => sim.act("messages", { profileId: "p-an", ...message })

/** A JPEG by its first bytes, as a data URL. */
const JPEG = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0x00]).toString("base64")}`

afterEach(stopSimulations)

describe("what the customer's message holds", () => {
    it("is a text when no kind is given", async () => {
        const sim = await build()

        const { result } = await write(sim, { text: "xin chao" })

        expect(result).toMatchObject({ from: "customer", kind: "text", text: "xin chao", url: null, location: null })
        await sim.close()
    })

    it("refuses a text message without words", async () => {
        const sim = await build()

        for (const message of [{}, { text: "" }, { text: "  " }])
            await expect(write(sim, message)).rejects.toMatchObject({
                params: { message: "A text message needs a text." },
            })
        expect(sim.received).toHaveLength(0)
        await sim.close()
    })
})

describe("what travels with a picture or a file", () => {
    it("keeps the chosen picture, or the sample one, and serves it", async () => {
        const sim = await build()

        const chosen = await write(sim, { kind: "image", picture: JPEG, text: "look" })
        const sample = await write(sim, { kind: "image" })

        expect(chosen.result).toMatchObject({
            text: "look",
            url: `${sim.origin}/files/${String(at(sim.state, "uploads", 0, "id"))}`,
        })
        expect(sample.result).toMatchObject({ text: null })
        expect(at(sim.state, "uploads", 0)).toMatchObject({ name: "anh.jpg", type: "image/jpeg" })
        expect(at(sim.state, "uploads", 1)).toMatchObject({ name: "anh.png", type: "image/png" })
        await sim.close()
    })

    it("refuses a picture that is neither JPEG nor PNG and keeps nothing", async () => {
        const sim = await build()

        await expect(write(sim, { kind: "image", picture: "data:image/png;base64,AAAA" })).rejects.toMatchObject({
            code: "ZALO_PICTURE_REFUSED",
        })
        expect(at(sim.state, "uploads")).toEqual([])
        await sim.close()
    })

    it("makes up a text file, since the screen sends no bytes", async () => {
        const sim = await build()

        const { result } = await write(sim, { kind: "file" })

        expect(result).toMatchObject({ fileName: ZALO_MESSAGES.vi["seed.customerFile"] })
        const content = Buffer.from(String(at(sim.state, "uploads", 0, "content")), "base64").toString("utf8")
        expect(content).toBe(ZALO_MESSAGES.vi["seed.customerFileText"])
        await sim.close()
    })
})

describe("the kinds without typed words", () => {
    it("takes a known sticker, the first one when none is named", async () => {
        const sim = await build()

        const named = await write(sim, { kind: "sticker", text: "sticker-ok" })
        const unnamed = await write(sim, { kind: "sticker" })

        expect(named.result).toMatchObject({ text: null, url: `${sim.origin}/files/sticker-ok` })
        expect(unnamed.result).toMatchObject({ url: `${sim.origin}/files/sticker-smile` })
        await expect(write(sim, { kind: "sticker", text: "sticker-none" })).rejects.toMatchObject({
            code: "ZALO_STICKER_UNKNOWN",
            params: { message: "A sticker is one of: sticker-smile, sticker-thanks, sticker-ok." },
        })
        await sim.close()
    })

    it("sends an invented place for a location", async () => {
        const sim = await build()

        const { result } = await write(sim, { kind: "location", text: "ignored" })

        expect(result).toMatchObject({ text: null, location: { latitude: 10.762, longitude: 106.66 } })
        await sim.close()
    })
})
