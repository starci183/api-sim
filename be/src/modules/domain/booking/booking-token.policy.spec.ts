import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { BOOKING_VENDOR } from "./booking-vendor.policy"
import { memberOf, tokenCall } from "@tests/fixtures/builders/booking.builder"
import { bookingSecretsIn } from "./booking-token.policy"
import { bookingJson } from "./booking-body.policy"

const SUBJECT: unique symbol = Symbol("booking-token.policy")

const bookingSim = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => BOOKING_VENDOR }, ...simulationProviders(BOOKING_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof BOOKING_VENDOR>(SUBJECT))
}

const PATH = "/token-based-authentication/exchange"

afterEach(stopSimulations)

describe("the Booking.com token exchange", () => {
    it("trades the id and secret for a token of one hour, in JSON or in XML", async () => {
        const sim = await bookingSim()
        const { clientId = "", clientSecret = "" } = sim.settings.values

        const json = await tokenCall(sim)
        const xml = await sim.call("POST", PATH, {
            headers: { "content-type": "application/xml" },
            body: `<request><client_id>${clientId}</client_id><client_secret>${clientSecret}</client_secret></request>`,
        })

        const jwt = String(memberOf(json.json, "jwt"))
        const claims = bookingJson(Buffer.from(jwt.split(".")[1] ?? "", "base64url"), 16_384)
        expect(Number(memberOf(claims, "exp")) - Number(memberOf(claims, "iat"))).toBe(3600)
        expect(memberOf(claims, "iss")).toBe("urn://connectivity-modern-auth/v1")
        expect(xml.text).toContain("<response>")
        expect(bookingSecretsIn(`x ${jwt} y`)).toEqual([jwt])
        await sim.close()
    })

    it("refuses a wrong secret, a missing one, another content type and another method", async () => {
        const sim = await bookingSim()

        const wrong = await tokenCall(sim, "not-it")
        const missing = await sim.call("POST", PATH, { json: { client_id: "x" } })
        const form = await sim.call("POST", PATH, { form: { client_id: "x" } })
        const get = await sim.call("GET", PATH)

        expect([wrong.status, missing.status, form.status, get.status]).toEqual([401, 400, 415, 405])
        expect(memberOf(wrong.json, "message")).toBe("Invalid or revoked client_id/client_secret.")
        expect(memberOf(sim.state, "tokens")).toEqual([])
        await sim.close()
    })

    it("gives at most thirty tokens an hour, and the token ends after an hour", async () => {
        const sim = await bookingSim()
        const first = String(memberOf((await tokenCall(sim)).json, "jwt"))
        for (let index = 1; index < 30; index += 1) await tokenCall(sim)

        const over = await tokenCall(sim)
        await sim.forward(3_600_000)
        const late = await sim.call("GET", "/messaging/messages/latest", {
            headers: { authorization: `Bearer ${first}` },
        })

        expect([over.status, late.status, (await tokenCall(sim)).status]).toEqual([429, 401, 200])
        await sim.close()
    })
})
