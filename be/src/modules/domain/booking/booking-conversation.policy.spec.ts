import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { BOOKING_VENDOR } from "./booking-vendor.policy"
import { asApp, memberOf, propertyOf } from "@tests/fixtures/builders/booking.builder"

const SUBJECT: unique symbol = Symbol("booking-conversation.policy")

const bookingSim = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => BOOKING_VENDOR }, ...simulationProviders(BOOKING_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof BOOKING_VENDOR>(SUBJECT))
}

const DAY_MS = 86_400_000

const setup = async () => {
    const sim = await bookingSim()
    const call = await asApp(sim)
    const base = `/messaging/properties/${propertyOf(sim)}/conversations`
    const chat = String(memberOf(sim.state, "conversations", 2, "id"))
    return { sim, call, base, chat }
}

afterEach(stopSimulations)

describe("the Booking.com conversations", () => {
    it("lists the newest first with only the latest message, and tells more from version 1.2", async () => {
        const { sim, call, base } = await setup()

        const plain = await call("GET", base)
        const typed = await call("GET", base, { headers: { "accept-version": "1.3" } })

        const first = memberOf(typed.json, "data", "conversations", 0)
        expect(memberOf(first, "conversation_reference")).toBe("4100200300")
        expect(memberOf(first, "messages", 0)).toMatchObject({
            message_type: "free_text",
            attributes: { is_redacted: false },
        })
        expect(memberOf(plain.json, "data", "conversations", 0, "messages", 0, "message_type")).toBeUndefined()
        await sim.close()
    })

    it("sends a message of the property and reads it back, by id and by reservation", async () => {
        const { sim, call, base, chat } = await setup()

        const sent = await call("POST", `${base}/${chat}`, {
            json: { message: { content: "Yes, we can.", attachment_ids: [] } },
        })
        const empty = await call("POST", `${base}/${chat}`, { json: { message: {} } })
        const byId = await call("GET", `${base}/${chat}`)
        const byType = await call("GET", `${base}/type/reservation`, {
            query: { conversation_reference: "4100200300" },
        })

        expect(memberOf(sent.json, "data", "guest_has_account")).toBe(true)
        expect(empty.status).toBe(400)
        expect(memberOf(byId.json, "data", "conversation", "messages", 0, "content")).toBe("Yes, we can.")
        expect(memberOf(byType.json, "data", "conversation", "conversation_id")).toBe(chat)
        await sim.close()
    })

    it("closes the conversation after the send window", async () => {
        const { sim, base, chat } = await setup()
        await sim.forward(60 * DAY_MS)
        const call = await asApp(sim)

        const read = await call("GET", `${base}/${chat}`)
        const sent = await call("POST", `${base}/${chat}`, { json: { message: { content: "Hello" } } })

        expect(memberOf(read.json, "data", "conversation", "access")).toBe("read_only")
        expect(sent.status).toBe(403)
        await sim.close()
    })

    it("answers 404 for a conversation that is not there", async () => {
        const { sim, call, base } = await setup()

        expect((await call("GET", `${base}/nothing`)).status).toBe(404)
        expect((await call("POST", `${base}/nothing`, { json: {} })).status).toBe(404)
        await sim.close()
    })
})
