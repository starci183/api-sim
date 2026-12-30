import { Test } from "@nestjs/testing"
import { agodaSignIn, AGODA_THREAD, AGODA_THREADS, memberOf } from "@tests/fixtures/builders/agoda.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { AGODA_VENDOR } from "./agoda-vendor.policy"

const SUBJECT: unique symbol = Symbol("agoda.message.policy")

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => AGODA_VENDOR }, ...simulationProviders(AGODA_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof AGODA_VENDOR>(SUBJECT))
}

const send = (sim: Awaited<ReturnType<typeof build>>, headers: Record<string, string>, body: object) =>
    sim.call("POST", AGODA_THREAD, { headers, json: body })

afterEach(stopSimulations)

describe("the messages of Agoda", () => {
    it("lists the seeded thread, takes an answer with 202 and marks it read with 204", async () => {
        const sim = await build()
        const headers = await agodaSignIn(sim)

        const listed = await sim.call("GET", AGODA_THREADS, { headers })
        const sent = await send(sim, headers, { message: { content: "One space is free.", attachment_ids: [] } })
        const marked = await sim.call("PUT", `${AGODA_THREAD}/read`, { headers })
        const thread = await sim.call("GET", AGODA_THREAD, { headers })

        expect(listed.json).toMatchObject({
            data: {
                next_page_id: null,
                conversations: [{ conversation_id: "700100200", conversation_reference: "800900100" }],
            },
            errors: [],
        })
        expect([sent.status, memberOf(sent.json, "data", "message_id")]).toEqual([202, "600500401"])
        expect(sent.headers["x-request-id"]).toBe(memberOf(sent.json, "meta", "ruid"))
        expect(marked.status).toBe(204)
        expect(memberOf(thread.json, "data", "conversation", "messages", 1, "sender_type")).toBe("property")
        expect(memberOf(thread.json, "data", "conversation", "participants", 0, "unread_messages_count")).toBe(0)
        await sim.close()
    })

    it("refuses a flat body, a text that is too long, an unknown query and another property", async () => {
        const sim = await build()
        const headers = await agodaSignIn(sim)

        const flat = await send(sim, headers, { content: "hello" })
        const long = await send(sim, headers, { message: { content: "\u0000".repeat(1500) } })
        const query = await sim.call("GET", AGODA_THREADS, { headers, query: { limit: "5" } })
        const foreign = await sim.call("GET", AGODA_THREADS.replace("5550001", "1234567"), { headers })
        const page = await sim.call("GET", AGODA_THREADS, { headers, query: { page_id: "nonsense" } })

        expect([flat.status, memberOf(flat.json, "errors", 0, "code")]).toEqual([400, "INVALID_REQUEST"])
        expect([long.status, memberOf(long.json, "errors", 0, "code")]).toEqual([413, "MESSAGE_TOO_LARGE"])
        expect([query.status, memberOf(query.json, "errors", 0, "field")]).toEqual([400, "limit"])
        expect([foreign.status, memberOf(foreign.json, "errors", 0, "code")]).toEqual([403, "PROPERTY_ACCESS_DENIED"])
        expect(memberOf(page.json, "errors", 0, "code")).toBe("INVALID_PAGE_ID")
        await sim.close()
    })

    it("pages a long thread from the newest message back", async () => {
        const sim = await build()
        const headers = await agodaSignIn(sim)
        for (const index of Array.from({ length: 50 }, (_, at) => at)) {
            await sim.act("messages", { bookingId: "800900100", text: `note ${index}` })
        }

        const newest = await sim.call("GET", AGODA_THREAD, { headers })
        const older = await sim.call("GET", AGODA_THREAD, {
            headers,
            query: { page_id: String(memberOf(newest.json, "data", "next_page_id")) },
        })

        expect(memberOf(newest.json, "data", "conversation", "messages", 49, "content")).toBe("note 49")
        expect(memberOf(older.json, "data", "conversation", "messages", 0, "message_id")).toBe("600500400")
        expect(memberOf(older.json, "data", "next_page_id")).toBeNull()
        await sim.close()
    })
})
