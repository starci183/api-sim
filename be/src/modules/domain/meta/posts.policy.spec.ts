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

const PAGE = "100900000000001"

const SUBJECT: unique symbol = Symbol("meta.posts.policy")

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

describe("posts", () => {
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

    it("does not publish a scheduled post before its time, then sends its feed event once", async () => {
        await sim.call("POST", `/${PAGE}/subscribed_apps`, {
            form: { access_token: token(), subscribed_fields: "feed" },
        })
        sim.received.length = 0
        const at = String(Date.parse("2026-01-15T03:20:00.000Z") / 1000)
        await sim.call("POST", `/${PAGE}/feed`, {
            form: { access_token: token(), message: "a", published: "false", scheduled_publish_time: at },
        })
        await sim.forward(19 * 60_000)
        expect(sim.received).toHaveLength(0)
        await sim.forward(60_000)
        expect(sim.received).toHaveLength(1)
        expect(state().posts[0]?.status).toBe("published")
    })

    it("refuses an empty post and a time too far ahead", async () => {
        const post = (form: Record<string, string>) =>
            sim.call("POST", `/${PAGE}/feed`, { form: { access_token: token(), ...form } })
        expect((await post({})).status).toBe(400)
        expect((await post({ message: "a", published: "false", scheduled_publish_time: "4102444800" })).status).toBe(
            400,
        )
    })
})
