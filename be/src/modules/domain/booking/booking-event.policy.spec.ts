import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { BOOKING_VENDOR } from "./booking-vendor.policy"
import { memberOf } from "@tests/fixtures/builders/booking.builder"
import { bookingJson } from "./booking-body.policy"

const SUBJECT: unique symbol = Symbol("booking-event.policy")

const bookingSim = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => BOOKING_VENDOR }, ...simulationProviders(BOOKING_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof BOOKING_VENDOR>(SUBJECT))
}

const write = { reservationId: "4100200300", text: "What time is check-in?" }

afterEach(stopSimulations)

describe("the Booking.com notifications", () => {
    it("sends a guest message with the login the app gave, when set to basic", async () => {
        const sim = await bookingSim()
        await sim.configure({ notificationAuth: "basic" })

        await sim.act("messages", write)

        const [got] = sim.received
        const login = `${sim.settings.values.notificationClientId}:${sim.settings.values.notificationClientSecret}`
        expect(got?.headers.authorization).toBe(`Basic ${Buffer.from(login).toString("base64")}`)
        const body = bookingJson(Buffer.from(got?.body ?? ""), 16_384)
        expect(memberOf(body, "metadata", "type")).toBe("MESSAGING_API_NEW_MESSAGE")
        expect(memberOf(body, "payload", "sender", "metadata", "participant_type")).toBe("guest")
        await sim.close()
    })

    it("calls the app's token URL first with oauth, and sends nothing without one", async () => {
        const sim = await bookingSim()

        await sim.act("messages", write)
        const silent = sim.received.length
        await sim.configure({ tokenUrl: sim.webhookUrl.replace("/webhook", "/token") })
        await sim.act("messages", write)

        expect(silent).toBe(0)
        expect([sim.received[0]?.path, sim.received[0]?.headers["content-type"]]).toEqual([
            "/token",
            "application/x-www-form-urlencoded",
        ])
        expect(new URLSearchParams(sim.received[0]?.body).get("grant_type")).toBe("client_credentials")
        await sim.close()
    })

    it("sends the notification with the bearer the token URL answered", async () => {
        const sim = await bookingSim()
        await sim.configure({ tokenUrl: sim.webhookUrl.replace("/webhook", "/token") })
        sim.reply(200, '{"access_token":"app-token"}')

        await sim.act("messages", write)

        expect(sim.received.map(({ path }) => path)).toEqual(["/token", "/webhook"])
        expect(sim.received[1]?.headers.authorization).toBe("Bearer app-token")
        expect(sim.received[1]?.body).toContain("MESSAGING_API_NEW_MESSAGE")
        await sim.close()
    })

    it("sends no notification when the token URL gives no token", async () => {
        const sim = await bookingSim()
        await sim.configure({ tokenUrl: sim.webhookUrl.replace("/webhook", "/token") })
        sim.reply(200, "no")

        await sim.act("messages", write)

        expect(sim.received.map(({ path }) => path)).toEqual(["/token"])
        await sim.close()
    })

    it("removes the words of a flagged message and tells the app", async () => {
        const sim = await bookingSim()
        await sim.configure({ notificationAuth: "basic" })
        const messageId = String(memberOf(sim.state, "conversations", 2, "messages", 0, "id"))

        await sim.act("flag-phishing", { messageId })
        await sim.act("flag-phishing", { messageId })

        expect(memberOf(sim.state, "conversations", 2, "messages", 0, "isRedacted")).toBe(true)
        expect(sim.received).toHaveLength(1)
        expect(sim.received[0]?.body).toContain("ACCSEC_PARTNER_PHISHING")
        await sim.close()
    })
})
