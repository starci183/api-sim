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

const SUBJECT: unique symbol = Symbol("meta.signin.policy")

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

describe("signin", () => {
    let sim: SimulationHarness

    beforeEach(async () => {
        sim = await start()
    })
    const state = (): MetaState => {
        const value: unknown = sim.state
        assertState(value)
        return value
    }

    it("keeps the query of the redirect_uri and gives a sign-in request one use", async () => {
        const opened = await sim.call("GET", "/dialog/oauth", {
            query: { client_id: sim.settings.values.appId ?? "", redirect_uri: "http://127.0.0.1:3000/cb?x=1" },
        })
        const requestId = new URL(opened.headers.location ?? "").searchParams.get("request")
        const input = { requestId, allow: true, profileId: "p-an" }
        const { result } = await sim.act("sign-in", input)
        expect(JSON.stringify(result)).toContain('"redirectTo":"http://127.0.0.1:3000/cb?x=1&code=AQsim')
        expect(state().codes[0]?.pageIds).toEqual([PAGE])
        await expect(sim.act("sign-in", input)).rejects.toMatchObject({ code: "META_ACTION_INPUT" })
    })
})
