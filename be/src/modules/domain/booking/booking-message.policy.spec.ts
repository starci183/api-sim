import type { SimulationRequest } from "@modules/platform/simulation-vendor"
import { mock } from "@starci/jest-preset"
import { Test } from "@nestjs/testing"
import { bookingPage, bookingPageStart, bookingVersion, conversationOf, lastActivity } from "./booking-message.policy"
import { bookingSeed } from "./booking-seed.policy"
import type { BookingConversation } from "./booking.contracts"
const SUBJECT: unique symbol = Symbol("booking-message.policy")

const subject = { bookingPage, bookingPageStart, bookingVersion, conversationOf, lastActivity, bookingSeed }

const build = async (): Promise<typeof subject> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => subject }],
    }).compile()
    return moduleRef.get<typeof subject>(SUBJECT)
}

type Opening = Parameters<typeof bookingSeed>[1]

const NOW = new Date("2026-01-15T03:00:00.000Z")
const OPENING: Opening = {
    place: mock<NonNullable<Opening["place"]>>({ name: "Garden", fields: { propertyId: "1000001" } }),
    shop: mock<Opening["shop"]>({ id: "shop-a", name: "Garden" }),
    content: "sample",
    part: "shop",
}

describe("a Booking.com conversation as the app reads it", () => {
    it("adds the type and the redaction mark only for the versions that have them", async () => {
        const { conversationOf: read, bookingSeed: seed, lastActivity: last } = await build()
        const state = seed(NOW, OPENING)
        const conversation = mock<BookingConversation>(state.conversations.at(2))
        const old = JSON.stringify(read(state, conversation, conversation.messages, 1.1, NOW))
        const newer = JSON.stringify(read(state, conversation, conversation.messages, 1.3, NOW))

        expect(old).not.toContain("message_type")
        expect(newer).toContain('"is_redacted":false')
        expect(last(state, conversation)).toBe(conversation.messages[0]?.at)
    })

    it("cuts a list in pages and reads the version and the page from the call", async () => {
        const { bookingPage: page, bookingPageStart: start, bookingVersion: version } = await build()
        const items = Array.from({ length: 51 }, (_, index) => index)

        expect([page(items, 0).next, page(items, 50).next, page(items, 50).page]).toEqual(["50", null, [50]])
        expect(start(mock<SimulationRequest>({ query: new URLSearchParams("page_id=-3") }))).toBe(0)
        expect(version(mock<SimulationRequest>({ headers: {} }))).toBe(1)
    })
})
