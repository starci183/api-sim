import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { BOOKING_VENDOR } from "./booking-vendor.policy"
import { asApp, propertyOf } from "@tests/fixtures/builders/booking.builder"
import { SEED_NAMES } from "@modules/platform/simulation-vendor"
import { childrenOf, pathOf, readXml, xmlText, type XmlElement } from "@modules/platform/xml"

const SUBJECT: unique symbol = Symbol("booking-reservation.policy")

const bookingSim = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => BOOKING_VENDOR }, ...simulationProviders(BOOKING_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof BOOKING_VENDOR>(SUBJECT))
}

const NEW = "/hotels/ota/OTA_HotelResNotif"
const MODIFY = "/hotels/ota/OTA_HotelResModifyNotif"

const rootOf = (text: string): XmlElement | undefined => {
    const read = readXml(Buffer.from(text))
    return read.ok ? read.root : undefined
}

const idsIn = (text: string, list: string, item: string): ReadonlyArray<string> =>
    childrenOf(pathOf(rootOf(text), list), item).map(
        (one) =>
            pathOf(one, "ResGlobalInfo", "HotelReservationIDs", "HotelReservationID")?.attributes.ResID_Value ?? "",
    )

const ack = (root: string, list: string, item: string, ...ids: ReadonlyArray<string>): string => {
    const named = ids.map(
        (id) =>
            `<${item}><ResGlobalInfo><HotelReservationIDs><HotelReservationID ResID_Value="${id}"/></HotelReservationIDs></ResGlobalInfo></${item}>`,
    )
    return `<?xml version="1.0"?><${root}><Success/><${list}>${named.join("")}</${list}></${root}>`
}

const newAck = (...ids: ReadonlyArray<string>) =>
    ack("OTA_HotelResNotifRS", "HotelReservations", "HotelReservation", ...ids)

afterEach(stopSimulations)

describe("the Booking.com reservations", () => {
    it("hands a new reservation out until the app acknowledges it", async () => {
        const sim = await bookingSim()
        const call = await asApp(sim)

        const first = await call("GET", NEW)
        const again = await call("GET", NEW)
        const taken = await call("POST", NEW, { body: newAck("4100200300") })
        const after = await call("GET", NEW)
        const named = await call("GET", NEW, { query: { id: "4100200300" } })

        const list = "HotelReservations"
        expect(idsIn(first.text, list, "HotelReservation")).toEqual(["4100200300"])
        expect(again.text).toContain("4100200300")
        expect(rootOf(first.text)?.name).toBe("OTA_HotelResNotifRQ")
        expect(
            xmlText(
                rootOf(first.text),
                list,
                "HotelReservation",
                "ResGlobalInfo",
                "Profiles",
                "ProfileInfo",
                "Profile",
                "Customer",
                "PersonName",
                "Surname",
            ),
        ).toBe(SEED_NAMES["p-an"].split(" ")[0])
        expect([taken.status, rootOf(taken.text)?.name]).toEqual([200, "OTA_HotelResNotifRS"])
        expect(taken.text).toContain("<Success/>")
        expect(idsIn(after.text, list, "HotelReservation")).toEqual([])
        expect(idsIn(named.text, list, "HotelReservation")).toEqual(["4100200300"])
        await sim.close()
    })

    it("queues a change and a cancellation on the other pull", async () => {
        const sim = await bookingSim()
        const call = await asApp(sim)

        await sim.act("change", { reservationId: "4100200299", nights: 3 })
        await sim.act("cancel", { reservationId: "4100200298" })
        const pulled = await call("GET", MODIFY)
        const wrong = await call("POST", NEW, { body: newAck("4100200299") })
        const right = await call("POST", MODIFY, {
            body: ack("OTA_HotelResModifyNotifRS", "HotelResModifies", "HotelResModify", "4100200298", "4100200299"),
        })

        expect(
            childrenOf(pathOf(rootOf(pulled.text), "HotelResModifies"), "HotelResModify").map(
                ({ attributes }) => attributes.ResStatus,
            ),
        ).toEqual(["Cancelled", "Modified"])
        expect([wrong.status, right.status]).toEqual([400, 200])
        expect(idsIn((await call("GET", MODIFY)).text, "HotelResModifies", "HotelResModify")).toEqual([])
        await sim.close()
    })
})

describe("an acknowledgement and a pull that are refused", () => {
    it("takes nothing of an acknowledgement it cannot take whole", async () => {
        const sim = await bookingSim()
        const call = await asApp(sim)

        const unknown = await call("POST", NEW, { body: newAck("4100200300", "9999999999") })
        const doctype = await call("POST", NEW, { body: `<!DOCTYPE a><a/>` })
        const empty = await call("POST", NEW, { body: newAck() })
        const errors = await call("POST", NEW, {
            body: '<OTA_HotelResNotifRS><Errors><Error Code="193" RecordID="4100200300"/></Errors></OTA_HotelResNotifRS>',
        })

        expect([unknown.status, doctype.status, empty.status, errors.status]).toEqual([404, 400, 400, 200])
        expect((await call("GET", NEW)).text).toContain("4100200300")
        await sim.close()
    })

    it("asks for the response token when the property is set so", async () => {
        const sim = await bookingSim()
        await sim.configure({ strictAck: "true" })
        const call = await asApp(sim)

        const pulled = await call("GET", NEW)
        const token =
            /ResID_Value="([\da-f]{8})" ResID_Source="BOOKING.COM" ResID_Type="18"/.exec(pulled.text)?.[1] ?? ""
        const without = await call("POST", NEW, { body: newAck("4100200300") })
        const withIt = await call("POST", NEW, {
            body: newAck("4100200300").replace(
                "</HotelReservationIDs>",
                `<HotelReservationID ResID_Value="${token}" ResID_Source="BOOKING.COM" ResID_Type="18"/></HotelReservationIDs>`,
            ),
        })

        expect([without.status, withIt.status]).toEqual([409, 200])
        await sim.close()
    })

    it("refuses another property and an unknown number", async () => {
        const sim = await bookingSim()
        const call = await asApp(sim)

        const other = await call("GET", NEW, { query: { hotel_ids: `${propertyOf(sim) + 1}` } })
        const unknown = await call("GET", NEW, { query: { id: "1" } })

        expect([other.status, unknown.status]).toEqual([403, 404])
        await sim.close()
    })

    it("gives every reservation on the B.XML pull, or an empty list", async () => {
        const sim = await bookingSim()
        const call = await asApp(sim)
        const path = "/hotels/xml/reservations"

        const all = await call("POST", path, { body: `<request><hotel_id>${propertyOf(sim)}</hotel_id></request>` })
        const later = await call("POST", path, {
            body: "<request><last_change>2027-01-01 00:00:00</last_change></request>",
        })

        expect(childrenOf(rootOf(all.text), "reservation").map((one) => xmlText(one, "status"))).toEqual([
            "new",
            "new",
            "new",
        ])
        expect(later.text).toContain("<reservations/>")
        await sim.close()
    })
})
