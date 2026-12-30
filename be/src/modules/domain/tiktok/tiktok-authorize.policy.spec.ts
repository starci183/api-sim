import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { TIKTOK_VENDOR } from "./tiktok-vendor.policy"

const SUBJECT: unique symbol = Symbol("tiktok.vendor.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TIKTOK_VENDOR }, ...simulationProviders(TIKTOK_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof TIKTOK_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("the sign-in address", () => {
    it("shows an error and never redirects a call it cannot check", async () => {
        const sim = await build()
        const good = {
            client_key: sim.settings.values.clientKey ?? "",
            redirect_uri: "https://app.example.test/back",
            scope: "user.info.basic",
            response_type: "code",
        }
        const bad = [
            { client_key: "other" },
            { redirect_uri: "javascript:alert(1)" },
            { redirect_uri: "/relative" },
            { scope: "" },
            { scope: "user.info.basic,everything" },
            { response_type: "token" },
            { code_challenge_method: "plain" },
        ]

        for (const change of bad) {
            const answer = await sim.call("GET", "/v2/auth/authorize/", { query: { ...good, ...change } })
            expect([answer.status, answer.headers.location]).toEqual([400, undefined])
        }
        expect((await sim.call("GET", "/v2/auth/authorize/", { query: good })).status).toBe(302)
        await sim.close()
    })
})
