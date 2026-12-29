import type { SimulationContext, SimulationRequest } from "@modules/platform/simulation-vendor"
import type { BookingStore } from "./booking-store.contracts"
import type { BookingToken } from "./booking.contracts"
import { mock } from "@starci/jest-preset"
import { Test } from "@nestjs/testing"
import { BOOKING_ACK_ROUTES } from "./booking-ack.policy"
import { bookingSeed } from "./booking-seed.policy"

const SUBJECT: unique symbol = Symbol("booking-ack.policy")

const subject = { BOOKING_ACK_ROUTES, bookingSeed }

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

describe("the acknowledgement of reservations", () => {
    it("takes a waiting reservation out of its queue and refuses it on the other endpoint", async () => {
        const { BOOKING_ACK_ROUTES: routes, bookingSeed: seed } = await build()
        const state = seed(NOW, OPENING)
        state.tokens = [mock<BookingToken>({ jwt: "a.b.c", expiresAt: "2027-01-01T00:00:00.000Z" })]
        const context = mock<SimulationContext<BookingStore>>({
            state,
            now: () => NOW,
            settings: mock<SimulationContext<BookingStore>["settings"]>({ values: {} }),
        })
        const call = (index: number, root: string, list: string, item: string) =>
            routes[index]?.handle(
                mock<SimulationRequest>({
                    path: routes[index]?.pattern,
                    params: {},
                    headers: { authorization: "Bearer a.b.c" },
                    rawBody: Buffer.from(
                        `<${root} xmlns="urn:app:names"><${list}><${item}><ResGlobalInfo><HotelReservationIDs>` +
                            `<HotelReservationID ResID_Value="4100200300"/>` +
                            `</HotelReservationIDs></ResGlobalInfo></${item}></${list}></${root}>`,
                    ),
                }),
                context,
            )

        const wrong = await call(1, "OTA_HotelResModifyNotifRS", "HotelResModifies", "HotelResModify")
        const right = await call(0, "OTA_HotelResNotifRS", "HotelReservations", "HotelReservation")

        expect([wrong?.status, right?.status]).toEqual([400, 200])
        expect(state.reservations[2]?.ackPending).toBeNull()
        expect(String(right?.body)).toContain('xmlns="urn:app:names"')
    })
})
