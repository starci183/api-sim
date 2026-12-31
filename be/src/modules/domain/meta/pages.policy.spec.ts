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

const SUBJECT: unique symbol = Symbol("meta.pages.policy")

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

describe("pages", () => {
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

    it("subscribes and checks the webhook address at once", async () => {
        sim.reply(200, "1158201444")
        const answer = await sim.call("POST", `/${PAGE}/subscribed_apps`, {
            json: { access_token: token(), subscribed_fields: ["messages", "feed"] },
        })
        expect(answer.json).toEqual({ success: true })
        expect(state().pages[0]?.subscribedFields).toEqual(["messages", "feed"])
        expect(state().webhookVerified).toBe(true)
    })

    it("takes every field of a Page the real subscription takes, and no invented one", async () => {
        const subscribe = (subscribed_fields: string) =>
            sim.call("POST", `/${PAGE}/subscribed_apps`, { json: { access_token: token(), subscribed_fields } })

        const taken = await subscribe("feed,messages,messaging_referrals,leadgen")
        const refused = await subscribe("feed,nope")

        expect(taken.json).toEqual({ success: true })
        expect(refused.status).toBe(400)
        expect(state().pages[0]?.subscribedFields).toEqual(["feed", "messages", "messaging_referrals", "leadgen"])
    })
})
