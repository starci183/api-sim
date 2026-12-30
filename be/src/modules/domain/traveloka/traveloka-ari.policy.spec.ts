import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { basicHeader } from "./traveloka-auth.policy"
import { TRAVELOKA_VENDOR } from "./traveloka-vendor.policy"

const SUBJECT: unique symbol = Symbol("traveloka.ari.policy")

const BASE = "/accom/v1/xml/opentravel/simprovider/ari"

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TRAVELOKA_VENDOR }, ...simulationProviders(TRAVELOKA_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof TRAVELOKA_VENDOR>(SUBJECT))
}

const authOf = (sim: SimulationHarness) => ({
    authorization: basicHeader(sim.settings.values.username ?? "", sim.settings.values.password ?? ""),
})

const post = (sim: SimulationHarness, path: string, body: string) =>
    sim.call("POST", `${BASE}${path}`, { headers: authOf(sim), body })

afterEach(stopSimulations)

describe("a Traveloka call of the hotel", () => {
    it("is refused with a wrong password, as XML and 401", async () => {
        const sim = await build()

        const answer = await sim.call("POST", `${BASE}/:ping`, {
            headers: { authorization: basicHeader(sim.settings.values.username ?? "", "wrong") },
            body: '<OTA_PingRQ EchoToken="t-1"/>',
        })

        expect(answer.status).toBe(401)
        expect(answer.text).toContain('Code="175"')
        expect(answer.text).toContain("OTA_PingRS")
        await sim.close()
    })

    it("answers a ping with what was sent and gives the rooms of the hotel only", async () => {
        const sim = await build()

        const ping = await post(sim, "/:ping", '<OTA_PingRQ EchoToken="t-1"><EchoData>here?</EchoData></OTA_PingRQ>')
        const other = await post(
            sim,
            "/accom-rooms/:get",
            '<OTA_HotelAvailRQ><AvailRequestSegments><AvailRequestSegment><HotelSearchCriteria><Criterion><HotelRef HotelCode="X"/></Criterion></HotelSearchCriteria></AvailRequestSegment></AvailRequestSegments></OTA_HotelAvailRQ>',
        )

        expect(ping.text).toContain("<EchoData>here?</EchoData>")
        expect(ping.text).toContain('EchoToken="t-1"')
        expect(other.text).toContain('Code="392"')
        await sim.close()
    })
})
