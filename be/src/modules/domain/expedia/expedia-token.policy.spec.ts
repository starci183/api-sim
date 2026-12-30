import { Test } from "@nestjs/testing"
import { expediaBasic, expediaBearer, memberOf } from "@tests/fixtures/builders/expedia.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { basicCredentialsOf, EXPEDIA_TOKEN_ROUTE } from "./expedia-token.policy"
import { EXPEDIA_VENDOR } from "./expedia-vendor.policy"

const SUBJECT: unique symbol = Symbol("expedia.token.policy")
const PATH = "/identity/oauth2/v3/token"
const ASK = '{"query":"{ notificationEventTypes { name } }"}'

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: simulationProviders(EXPEDIA_VENDOR) }).compile()
    return createSimulationHarness(moduleRef, EXPEDIA_VENDOR)
}

afterEach(stopSimulations)

describe("the token service of Expedia", () => {
    it("is an open POST route", async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: SUBJECT, useFactory: () => EXPEDIA_TOKEN_ROUTE }],
        }).compile()

        const route = moduleRef.get<typeof EXPEDIA_TOKEN_ROUTE>(SUBJECT)

        expect([route.method, route.pattern, route.access]).toEqual(["POST", PATH, "open"])
    })

    it("reads the two halves of a Basic header and nothing of another one", () => {
        const basic = `Basic ${Buffer.from("key:se:cret").toString("base64")}`

        expect(basicCredentialsOf(basic)).toEqual({ id: "key", secret: "se:cret" })
        expect(basicCredentialsOf("Bearer x")).toBeNull()
    })

    it("answers a client_credentials request with a bearer token of 1799 seconds", async () => {
        const sim = await build()

        const answer = await sim.call("POST", PATH, {
            headers: { authorization: expediaBasic(sim) },
            form: { grant_type: "client_credentials" },
        })

        expect(answer.status).toBe(200)
        expect(answer.json).toMatchObject({ token_type: "bearer", expires_in: 1799 })
    })

    it("refuses wrong credentials and another grant", async () => {
        const sim = await build()

        const wrong = await sim.call("POST", PATH, {
            headers: { authorization: "Basic eDp5" },
            form: { grant_type: "client_credentials" },
        })
        const password = await sim.call("POST", PATH, {
            headers: { authorization: expediaBasic(sim) },
            form: { grant_type: "password" },
        })

        expect([wrong.status, memberOf(wrong.json, "error")]).toEqual([401, "invalid_client"])
        expect([password.status, memberOf(password.json, "error")]).toEqual([400, "unsupported_grant_type"])
    })

    it("stops taking a token when its life has passed", async () => {
        const sim = await build()
        const headers = await expediaBearer(sim)

        const before = await sim.call("POST", "/supply/lodging/graphql", { headers, body: ASK })
        await sim.forward(1_800_000)
        const after = await sim.call("POST", "/supply/lodging/graphql", { headers, body: ASK })

        expect([before.status, after.status, after.text]).toEqual([200, 401, ""])
    })
})
