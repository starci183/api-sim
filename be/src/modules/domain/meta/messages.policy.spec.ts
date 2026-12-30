import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { isRecord } from "@modules/platform/primitives"
import type { MetaState } from "./meta.contracts"
import { META_VENDOR } from "./vendor.policy"

const SUBJECT: unique symbol = Symbol("meta.messages.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const start = async (): Promise<SimulationHarness> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => META_VENDOR }, ...simulationProviders(META_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof META_VENDOR>(SUBJECT))
}

const isState = (value: unknown): boolean => isRecord(value) && Array.isArray(value.pages)

const assertState: (value: unknown) => asserts value is MetaState = (value) => {
    expect(isState(value)).toBe(true)
}

afterEach(stopSimulations)

describe("messages", () => {
    let sim: SimulationHarness

    beforeEach(async () => {
        sim = await start()
    })
    const state = (): MetaState => {
        const value: unknown = sim.state
        assertState(value)
        return value
    }
    const token = (): string => sim.settings.values.pageToken ?? ""

    const send = (body: object) => sim.call("POST", "/me/messages", { json: { access_token: token(), ...body } })
    const chat = () => state().conversations.find((one) => one.profileId === "p-an")

    it("answers up to 24 hours exactly, and later only with the human agent tag", async () => {
        const recipient = { id: chat()?.scopedId }
        const last = Date.parse(chat()?.lastCustomerAt ?? "")
        await sim.forward(last + 86_400_000 - sim.clock.now().getTime())
        expect((await send({ recipient, message: { text: "a" } })).status).toBe(200)
        await sim.forward(1000)
        expect((await send({ recipient, message: { text: "a" } })).status).toBe(400)
        expect((await send({ recipient, message: { text: "a" }, tag: "HUMAN_AGENT" })).status).toBe(200)
    })

    it("stores an attachment as a file of the vendor port and accepts a sender action", async () => {
        const recipient = { id: chat()?.scopedId }
        const attachment = { type: "image", payload: { url: "http://example.test/a.png" } }
        await send({ recipient, message: { attachment } })
        expect(chat()?.messages.at(-1)?.attachments[0]?.url.startsWith(`${sim.origin}/_media/`)).toBe(true)
        const before = chat()?.messages.length
        expect((await send({ recipient, sender_action: "typing_on" })).status).toBe(200)
        expect(chat()?.messages).toHaveLength(before ?? 0)
        expect((await send({ recipient, message: {} })).status).toBe(400)
        expect((await send({ recipient: { id: "1" }, message: { text: "a" } })).status).toBe(400)
    })
})
