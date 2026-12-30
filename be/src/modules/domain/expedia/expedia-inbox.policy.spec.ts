import { Test } from "@nestjs/testing"
import { askExpedia, memberOf, textOf } from "@tests/fixtures/builders/expedia.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { pageOf } from "./expedia-inbox.policy"
import { EXPEDIA_VENDOR } from "./expedia-vendor.policy"

const SUBJECT: unique symbol = Symbol("expedia.inbox.policy")

const RANGE = { creationDateTime: { from: "2025-12-20T00:00:00.000Z", to: "2026-01-16T00:00:00.000Z" } }

const THREADS = `query ($filters: PropertyMessageThreadsFiltersInput!) {
    property(id: "12345678") {
        messageThreads(filters: $filters) {
            totalCount
            elements {
                id
                reservationSummary { alternativeIds { supplierId } }
                messages(limit: 5) { elements { id body { value } messageThread { id } } }
            }
        }
    }
}`

const SEND = `mutation ($input: SendMessageInput!) { sendMessage(input: $input) { messageId } }`

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: simulationProviders(EXPEDIA_VENDOR) }).compile()
    return createSimulationHarness(moduleRef, EXPEDIA_VENDOR)
}

afterEach(stopSimulations)

describe("the messaging operations", () => {
    it("pages a list with a cursor and bounds the limit", async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: SUBJECT, useFactory: () => pageOf }],
        }).compile()
        const page = moduleRef.get<typeof pageOf>(SUBJECT)

        const first = page([1, 2, 3], { limit: 2 })

        expect([first.elements, first.totalCount]).toEqual([[1, 2], 3])
        expect(page([1, 2, 3], { limit: 2, cursor: first.cursor })).toMatchObject({ elements: [3], cursor: null })
        expect(() => page([], { limit: 51 })).toThrow("EXPEDIA_INPUT_INVALID")
    })

    it("reads a thread, sends into it and reads the message back", async () => {
        const sim = await build()

        const listed = await askExpedia(sim, THREADS, { filters: RANGE })
        const thread = ["data", "property", "messageThreads", "elements", 0]
        const messageThreadId = textOf(listed.json, ...thread, "id")
        const sent = await askExpedia(sim, SEND, { input: { messageThreadId, body: "See you." } })
        const id = textOf(sent.json, "data", "sendMessage", "messageId")
        const one = await askExpedia(sim, `{ message(id: "${id}") { fromRole reviewStatus } }`)
        const read = await askExpedia(sim, `{ messageThread(id: "${messageThreadId}") { messages { totalCount } } }`)

        expect(memberOf(listed.json, ...thread, "messages", "elements", 0, "messageThread", "id")).toBe(messageThreadId)
        expect(memberOf(one.json, "data", "message")).toEqual({ fromRole: "SUPPLIER", reviewStatus: "IN_REVIEW" })
        expect(memberOf(read.json, "data", "messageThread", "messages", "totalCount")).toBe(2)
    })

    it("lists the messages of the property and refuses a range over thirty days", async () => {
        const sim = await build()
        const query = `query ($filters: PropertyMessagesFiltersInput!) {
            property(id: "12345678") { messages(filters: $filters) { totalCount } }
        }`

        const listed = await askExpedia(sim, query, { filters: RANGE })
        const long = await askExpedia(sim, query, {
            filters: { creationDateTime: { from: "2025-10-01T00:00:00.000Z", to: "2026-01-16T00:00:00.000Z" } },
        })

        expect(memberOf(listed.json, "data", "property", "messages", "totalCount")).toBe(1)
        expect(memberOf(long.json, "errors", 0, "extensions", "code")).toBe("BAD_USER_INPUT")
    })

    it("refuses an attachment and an unknown thread", async () => {
        const sim = await build()

        const attached = await askExpedia(sim, SEND, {
            input: { messageThreadId: "11111111-1111-4111-8111-111111111111", attachmentIds: ["a"] },
        })
        const unknown = await askExpedia(sim, SEND, { input: { messageThreadId: "nope", body: "x" } })

        expect(memberOf(attached.json, "errors", 0, "extensions", "code")).toBe("BAD_USER_INPUT")
        expect(memberOf(unknown.json, "errors", 0, "extensions", "code")).toBe("NOT_FOUND")
    })
})
