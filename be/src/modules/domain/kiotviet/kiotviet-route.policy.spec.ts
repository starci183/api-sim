import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { KIOTVIET_VENDOR } from "./kiotviet-vendor.policy"
import { kiotvietWords } from "./kiotviet-words.policy"
import { Test } from "@nestjs/testing"
import { connectedHeaders, member } from "@tests/fixtures/builders/kiotviet.builder"

const SUBJECT: unique symbol = Symbol("kiotviet.route.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => KIOTVIET_VENDOR }, ...simulationProviders(KIOTVIET_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof KIOTVIET_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("a call of the public API", () => {
    it("refuses a missing token, another store name and a switched-off connection", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)

        const none = await sim.call("GET", "/branches", { headers: { retailer: "tiemmau" } })
        const stranger = await sim.call("GET", "/branches", { headers: { ...headers, retailer: "other" } })
        await sim.configure({ apiOn: "false" })
        const off = await sim.call("GET", "/branches", { headers })

        expect([none.status, stranger.status, off.status]).toEqual([401, 401, 401])
        expect(member(none.json, "responseStatus", "errorCode")).toBe("UnauthorizedException")
        await sim.close()
    })

    it("answers 429 once the hour holds 5000 GET calls, and again serves after it", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        Object.assign(Object(sim.state), { reads: { since: "2026-01-15T03:00:00.000Z", count: 4999 } })

        const last = await sim.call("GET", "/branches", { headers })
        const over = await sim.call("GET", "/branches", { headers })
        await sim.forward(3_600_000)
        const later = await sim.call("GET", "/branches", { headers })

        expect([last.status, over.status, later.status]).toEqual([200, 429, 200])
        await sim.close()
    })

    it("answers the order calls with the setting's sentence while orders are off", async () => {
        const sim = await build()
        const headers = await connectedHeaders(sim)
        await sim.configure({ allowOrders: "false" })

        const answer = await sim.call("GET", "/orders", { headers })

        expect([answer.status, member(answer.json, "responseStatus", "message")]).toEqual([
            400,
            kiotvietWords("message.ordersOff"),
        ])
        await sim.close()
    })
})
