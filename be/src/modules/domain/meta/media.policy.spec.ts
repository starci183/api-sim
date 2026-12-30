import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { META_VENDOR } from "./vendor.policy"

const SUBJECT: unique symbol = Symbol("meta.media.policy")
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.from("the photo of An")])
const dataUrl = (type: string, bytes: Buffer) => `data:${type};base64,${bytes.toString("base64")}`

afterEach(stopSimulations)

describe("media", () => {
    let sim: SimulationHarness

    beforeEach(async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: SUBJECT, useFactory: () => META_VENDOR }, ...simulationProviders(META_VENDOR)],
        }).compile()
        sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof META_VENDOR>(SUBJECT))
    })

    afterEach(async () => {
        await sim.close()
    })

    it("serves the picture a customer sent, byte for byte, at its own address", async () => {
        await sim.act("messages", { profileId: "p-an", image: true, picture: dataUrl("image/jpeg", JPEG) })

        const path = /_media\/[\da-f]+\.jpg/.exec(JSON.stringify(sim.state))?.[0] ?? ""
        const answer = await sim.call("GET", `/${path}`)

        expect(answer.headers["content-type"]).toBe("image/jpeg")
        expect(answer.text).toBe(JPEG.toString())
    })

    it("refuses a picture whose bytes are no picture", async () => {
        const picture = dataUrl("image/png", Buffer.from("<svg/>"))

        await expect(sim.act("messages", { profileId: "p-an", image: true, picture })).rejects.toThrow()
        expect(sim.received).toHaveLength(0)
    })
})
