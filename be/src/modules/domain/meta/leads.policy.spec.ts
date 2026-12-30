import { SEED_NAMES } from "@modules/platform/simulation-vendor"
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

const SUBJECT: unique symbol = Symbol("meta.leads.policy")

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

describe("leads", () => {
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

    it("fills the form from the profile and needs leads_retrieval", async () => {
        await sim.act("leads", { profileId: "p-binh" })
        expect(state().leads[0]?.fields).toEqual({
            full_name: SEED_NAMES["p-binh"],
            email: "binh@example.test",
            phone_number: "+84900000002",
        })
        state().tokens = state().tokens.map((one) => ({ ...one, scopes: [] }))
        const answer = await sim.call("GET", `/${PAGE}/leadgen_forms`, { query: { access_token: token() } })
        expect(answer.status).toBe(403)
    })
})
