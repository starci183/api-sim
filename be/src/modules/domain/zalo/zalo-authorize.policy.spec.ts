import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { ZALO_VENDOR } from "./zalo-vendor.policy"

const SUBJECT: unique symbol = Symbol("zalo.authorize.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ZALO_VENDOR }, ...simulationProviders(ZALO_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof ZALO_VENDOR>(SUBJECT))
}

/** One member of an answer. */
const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

/** Opens the permission page with the right app unless `query` says otherwise. */
const open = (sim: SimulationHarness, query: Record<string, string> = {}) =>
    sim.call("GET", "/v4/oa/permission", {
        query: {
            app_id: sim.settings.values.appId ?? "",
            redirect_uri: "http://127.0.0.1:3000/zalo/callback",
            ...query,
        },
    })

afterEach(stopSimulations)

describe("the Zalo permission page", () => {
    it("keeps the request and redirects to its screen", async () => {
        const sim = await build()

        const page = await open(sim, { state: "s1", code_challenge: "c1" })

        const screen = new URL(page.headers.location ?? "")
        const id = screen.searchParams.get("request")
        expect([page.status, screen.pathname]).toEqual([302, "/zalo/permission"])
        expect(at(sim.state, "signInRequests")).toEqual([
            {
                id,
                appId: sim.settings.values.appId,
                redirectUri: "http://127.0.0.1:3000/zalo/callback",
                state: "s1",
                codeChallenge: "c1",
                at: "2026-01-15T03:00:00.000Z",
            },
        ])
        await sim.close()
    })

    it("keeps null for a request without state and PKCE", async () => {
        const sim = await build()

        await open(sim)

        expect(at(sim.state, "signInRequests", 0)).toMatchObject({ state: null, codeChallenge: null })
        await sim.close()
    })

    it("answers 400 and keeps nothing for a wrong app id or a redirect that is no web address", async () => {
        const sim = await build()

        const wrong = [
            await open(sim, { app_id: "sim_za_other" }),
            await open(sim, { app_id: "" }),
            await open(sim, { redirect_uri: "" }),
            await open(sim, { redirect_uri: "/relative" }),
            await open(sim, { redirect_uri: "javascript:alert(1)" }),
        ]

        expect(wrong.map((answer) => answer.status)).toEqual([400, 400, 400, 400, 400])
        expect(at(sim.state, "signInRequests")).toEqual([])
        await sim.close()
    })
})
