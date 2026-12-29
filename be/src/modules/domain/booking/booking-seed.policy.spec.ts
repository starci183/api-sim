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

    it("opens empty for a shop without sample content, under its own name", async () => {
        const { bookingSeed: seed, bookingDress: dress } = await build()
        const state = seed(NOW, {
            shop: mock<Opening["shop"]>({ id: "shop-b", name: "River" }),
            content: mock<Extract<Opening["content"], object>>(),
            part: "shop",
        })
        const first = state.propertyId

        expect(state.reservations).toEqual([])
        dress(state, mock<Opening["shop"]>({ id: "shop-c", name: "Hill" }))
        expect([state.propertyName, state.propertyId === first]).toEqual(["Hill", false])
    })
})
