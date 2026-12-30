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

const SUBJECT: unique symbol = Symbol("meta.comments.policy")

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

describe("comments", () => {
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

    it("nests a reply to a reply under the first comment and removes the whole thread", async () => {
        const post = state().posts[0]
        const first = post?.comments[0]?.id ?? ""
        await sim.act("comments", { profileId: "p-an", postId: post?.id, message: "a", parentId: first })
        const reply = state().posts[0]?.comments.at(-1)
        expect(reply?.parentId).toBe(first)
        await sim.act("comments", { profileId: "p-an", postId: post?.id, message: "b", parentId: reply?.id })
        expect(state().posts[0]?.comments.at(-1)?.parentId).toBe(first)
        const answer = await sim.call("DELETE", `/${first}`, { query: { access_token: token() } })
        expect(answer.json).toEqual({ success: true })
        expect(state().posts[0]?.comments.map((one) => one.id)).not.toContain(reply?.id)
    })

    it("names a customer by the id the Page knows", async () => {
        const post = state().posts[0]
        const answer = await sim.call("GET", `/${post?.id}/comments`, {
            query: { access_token: token(), fields: "from" },
        })
        const binh = state().conversations.find((one) => one.profileId === "p-binh")
        expect(answer.text).toContain(`"id":"${binh?.scopedId}"`)
    })
})
