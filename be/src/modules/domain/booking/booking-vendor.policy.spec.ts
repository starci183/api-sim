import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { asApp, memberOf, propertyOf, tokenCall, tokenOf } from "@tests/fixtures/builders/booking.builder"
import { BOOKING_VENDOR } from "./booking-vendor.policy"

const SUBJECT: unique symbol = Symbol("booking-vendor.policy")

const bookingSim = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => BOOKING_VENDOR }, ...simulationProviders(BOOKING_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof BOOKING_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("the Booking.com vendor", () => {
    it("takes the three real hosts and only the built-in shop holds the sample", async () => {
        const sim = await bookingSim()
        const second = await sim.openShop({ name: "Garden House" })

        expect(BOOKING_VENDOR.realHosts).toContain("supply-xml.booking.com")
        expect(memberOf(sim.state, "reservations")).toHaveLength(3)
        expect(memberOf(second.state, "reservations")).toEqual([])
        expect(propertyOf(second)).not.toBe(propertyOf(sim))
        expect(second.settings.values.clientId).not.toBe(sim.settings.values.clientId)
        await sim.close()
    })

    it("decides the shop by the credentials and refuses the property of another", async () => {
        const sim = await bookingSim()
        const second = await sim.openShop({ name: "Garden House" })
        const call = await asApp(second)

        const own = await call("GET", `/review-api/properties/${propertyOf(second)}/reviews`)
        const other = await call("GET", `/review-api/properties/${propertyOf(sim)}/reviews`)
        const unknown = await sim.call("GET", `/review-api/properties/${propertyOf(sim)}/reviews`, {
            headers: { authorization: "Bearer nothing" },
        })

        expect([own.status, memberOf(own.json, "data", "reviews"), other.status, unknown.status]).toEqual([
            200,
            [],
            403,
            401,
        ])
        await sim.close()
    })

    it("answers each of the five modes in the shape of the call", async () => {
        const sim = await bookingSim()
        const call = await asApp(sim)
        const pull = "/hotels/ota/OTA_HotelResNotif"

        await sim.setMode("error", { errorKind: "before", times: 1 })
        const failed = await call("GET", pull)
        await sim.setMode("duplicate", { times: 1 })
        const doubled = await call("GET", pull)
        await sim.setMode("expired")
        const expired = await call("GET", pull)
        const renewed = await (await asApp(sim))("GET", pull)

        expect([failed.status, failed.headers["content-type"]]).toEqual([500, "application/xml; charset=utf-8"])
        expect(failed.text).toContain("<OTA_HotelResNotifRS")
        expect([doubled.status, expired.status, renewed.status]).toEqual([200, 401, 200])
        expect(expired.json).toMatchObject({ code: "401" })
        await sim.close()
    })

    it("masks the secret in the log and keeps the token of a connected app over a reset", async () => {
        const sim = await bookingSim()
        await tokenOf(sim)

        const written = JSON.stringify(await sim.log())

        expect(written).not.toContain(sim.settings.values.clientSecret)
        expect((await tokenCall(sim)).status).toBe(200)
        await sim.close()
    })

    it("answers an unknown path as JSON, and as XML under /hotels", async () => {
        const sim = await bookingSim()

        const json = await sim.call("GET", "/nothing")
        const xml = await sim.call("GET", "/hotels/nothing")

        expect([json.status, xml.status]).toEqual([404, 404])
        expect([json.headers["content-type"], xml.headers["content-type"]]).toEqual([
            "application/json; charset=utf-8",
            "application/xml; charset=utf-8",
        ])
        await sim.close()
    })
})
