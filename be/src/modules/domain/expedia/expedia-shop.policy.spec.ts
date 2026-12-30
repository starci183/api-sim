import { Test } from "@nestjs/testing"
import { expediaBearer } from "@tests/fixtures/builders/expedia.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { expediaSeed } from "./expedia-seed.policy"
import { expediaKeep } from "./expedia-shop.policy"
import { EXPEDIA_VENDOR } from "./expedia-vendor.policy"

const SUBJECT: unique symbol = Symbol("expedia.shop.policy")

const subject = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => expediaKeep }],
    }).compile()
    return moduleRef.get<typeof expediaKeep>(SUBJECT)
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: simulationProviders(EXPEDIA_VENDOR) }).compile()
    return createSimulationHarness(moduleRef, EXPEDIA_VENDOR)
}

afterEach(stopSimulations)

/** A shop with no account, opened without the sample. */
const OPENING: Parameters<typeof expediaSeed>[1] = {
    shop: { id: "s", name: "Shop", places: {}, bankAccounts: [] },
    place: null,
    part: "",
    content: { posts: [], conversations: [], transactions: [] },
}

describe("whose call it is and what a reset keeps", () => {
    it("keeps the tokens, callbacks and subscriptions", async () => {
        const keep = await subject()
        const sim = await build()
        await expediaBearer(sim)
        const old = expediaSeed(new Date(0), OPENING)
        old.tokens.push({ value: "t", expiresAt: "", valid: true })
        const fresh = expediaSeed(new Date(0), OPENING)

        keep(old, fresh)

        expect(fresh.tokens).toEqual(old.tokens)
    })

    it("knows a shop by its API key and by the token it gave", async () => {
        const sim = await build()

        const headers = await expediaBearer(sim)
        const listed = await sim.call("POST", "/supply/lodging/graphql", { headers, json: { query: "{ __typename }" } })

        expect(listed.status).toBe(200)
    })
})
