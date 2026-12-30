import { Test } from "@nestjs/testing"
import { agodaSignIn, AGODA_THREAD, AGODA_THREADS, memberOf } from "@tests/fixtures/builders/agoda.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { AGODA_VENDOR } from "./agoda-vendor.policy"

const SUBJECT: unique symbol = Symbol("agoda.chat.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => AGODA_VENDOR }, ...simulationProviders(AGODA_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof AGODA_VENDOR>(SUBJECT))
}

afterEach(stopSimulations)

describe("the thread of a booking", () => {
    it("closes after the write window and opens again when the guest writes", async () => {
        const sim = await build()
        await sim.forward(40 * 86_400_000)
        const headers = await agodaSignIn(sim)
        const answer = { headers, json: { message: { content: "Hello" } } }

        const closed = await sim.call("POST", AGODA_THREAD, answer)
        await sim.act("messages", { bookingId: "800900100", text: "I left my coat." })
        const open = await sim.call("POST", AGODA_THREAD, answer)

        expect([closed.status, memberOf(closed.json, "errors", 0, "code")]).toEqual([403, "CONVERSATION_READ_ONLY"])
        expect(open.status).toBe(202)
        await sim.close()
    })

    it("counts what the property has not read, and an answer resets that count", async () => {
        const sim = await build()
        const headers = await agodaSignIn(sim)
        await sim.act("messages", { bookingId: "800900100", text: "Anybody there?", sender: "agoda" })

        const waiting = await sim.call("GET", AGODA_THREAD, { headers })
        await sim.call("POST", AGODA_THREAD, { headers, json: { message: { content: "Yes." } } })
        const answered = await sim.call("GET", AGODA_THREAD, { headers })

        expect(memberOf(waiting.json, "data", "conversation", "participants")).toMatchObject([
            { type: "property", unread_messages_count: 2 },
            { type: "guest", unread_messages_count: 0 },
        ])
        expect(memberOf(answered.json, "data", "conversation", "participants")).toMatchObject([
            { type: "property", unread_messages_count: 0 },
            { type: "guest", unread_messages_count: 1 },
        ])
        await sim.close()
    })

    it("is opened empty for a booking by its id, and only for a booking there is", async () => {
        const sim = await build()
        const headers = await agodaSignIn(sim)
        const { result } = await sim.act("book", { profileId: "p-binh" })
        const reservation = `${AGODA_THREADS}/type/reservation`
        const ask = (conversation_reference: string) =>
            sim.call("GET", reservation, { headers, query: { conversation_reference } })

        const found = await ask(String(memberOf(result, "id")))
        const unknown = await ask("1")

        expect(found.json).toMatchObject({ data: { next_page_id: null, conversation: { access: "read_write" } } })
        expect(unknown.status).toBe(404)
        await sim.close()
    })
})
