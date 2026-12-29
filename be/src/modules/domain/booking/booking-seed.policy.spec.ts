import { mock } from "@starci/jest-preset"
import { Test } from "@nestjs/testing"
import { bookingDress } from "./booking-seed.policy"
import { bookingSeed } from "./booking-seed.policy"

const SUBJECT: unique symbol = Symbol("booking-seed.policy")

const subject = { bookingDress, bookingSeed }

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

describe("the Booking.com data of a shop", () => {
    it("opens with three reservations, one of them waiting, and reviews of the past ones", async () => {
        const { bookingSeed: seed } = await build()
        const state = seed(NOW, OPENING)

        expect(state.reservations.map((one) => one.ackPending)).toEqual([null, null, "new"])
        expect(state.reviews).toHaveLength(2)
        expect(state.conversations.flatMap((one) => one.messages)).toHaveLength(1)
    })

    it("opens empty without sample content, under the name and id of its account", async () => {
        const { bookingSeed: seed, bookingDress: dress } = await build()
        const state = seed(NOW, {
            place: mock<NonNullable<Opening["place"]>>({ name: "Garden", fields: { propertyId: "1000001" } }),
            shop: mock<Opening["shop"]>({ id: "shop-b", name: "River" }),
            content: mock<Extract<Opening["content"], object>>(),
            part: "shop",
        })
        const first = state.propertyId

        expect(state.reservations).toEqual([])
        dress(
            state,
            mock<Opening["shop"]>(),
            mock<NonNullable<Opening["place"]>>({ name: "Hill", fields: { propertyId: "2000002" } }),
        )
        expect([first, state.propertyName, state.propertyId]).toEqual([1000001, "Hill", 2000002])
    })
})
