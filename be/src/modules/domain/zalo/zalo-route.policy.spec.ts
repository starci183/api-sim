import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { ZALO_VENDOR } from "./zalo-vendor.policy"

const SUBJECT: unique symbol = Symbol("zalo.route.policy")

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

/** Gives the vendor a living access token, and answers the header that carries it. */
const signedIn = (sim: SimulationHarness) => {
    Object.assign(Object(sim.state), {
        tokens: {
            accessToken: "access-a",
            accessExpiresAt: "2026-01-16T04:00:00.000Z",
            accessValid: true,
            renewalToken: "renewal-a",
            refreshExpiresAt: "2026-04-15T03:00:00.000Z",
        },
    })
    return { access_token: "access-a" }
}

const read = (sim: SimulationHarness, token?: string) =>
    sim.call("GET", "/v2.0/oa/getoa", token === undefined ? {} : { headers: { access_token: token } })

const business = (sim: SimulationHarness, token: string) =>
    sim.call("GET", "/message/quota", { headers: { access_token: token } })

afterEach(stopSimulations)

describe("the Zalo token check", () => {
    it("refuses every token before the first consent", async () => {
        const sim = await build()

        expect((await read(sim, "access-a")).json).toMatchObject({ error: -216 })
        expect((await business(sim, "access-a")).json).toMatchObject({ error: -124 })
        await sim.close()
    })

    it("tells a missing or wrong token apart by the host", async () => {
        const sim = await build()
        signedIn(sim)

        expect((await read(sim)).json).toMatchObject({ error: -216 })
        expect((await read(sim, "access-b")).json).toMatchObject({ error: -216 })
        expect((await business(sim, "access-b")).json).toMatchObject({ error: -124 })
        await sim.close()
    })

    it("serves until the instant of expiry, then each host names it its way", async () => {
        const sim = await build()
        signedIn(sim)

        await sim.forward(25 * 3_600_000 - 1)
        const before = await read(sim, "access-a")
        await sim.forward(1)
        const after = await read(sim, "access-a")
        const template = await business(sim, "access-a")

        expect(before.json).toMatchObject({ error: 0 })
        expect(after.json).toMatchObject({ error: -220 })
        expect(template.json).toMatchObject({ error: -124 })
        await sim.close()
    })

    it("refuses a token the control screens expired", async () => {
        const sim = await build()
        signedIn(sim)
        Object.assign(Object(at(sim.state, "tokens")), { accessValid: false })

        expect((await read(sim, "access-a")).json).toMatchObject({ error: -220 })
        await sim.close()
    })
})
