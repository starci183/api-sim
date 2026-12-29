import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { childOf, pathOf, readXml } from "@modules/platform/xml"
import type { TravelokaState } from "./traveloka.contracts"

type Heard = NonNullable<SimulationVendor<TravelokaState>["webhookTried"]>

/**
 * Reads the `OTA_HotelResNotifRS` of the app: whether it took the booking, its own number for it, and the code of a
 * refusal. The availability check changes no booking.
 */
export const travelokaHeard: Heard = ({ event, verdict, receipt }, context) => {
    if (!verdict.ok || receipt === null || event.type === "AvailabilityCheck") return
    const sent = typeof event.payload === "string" ? event.payload : ""
    const booking = context.state.bookings.find((each) => sent.includes(`"${each.id}"`))
    const read = readXml(Buffer.from(receipt.body))
    if (!booking || !read.ok) return
    const reservation = pathOf(read.root, "HotelReservations", "HotelReservation")
    const ids = reservation && pathOf(reservation, "ResGlobalInfo", "HotelReservationIDs")
    const refused = childOf(read.root, "Errors")
    booking.accepted = !refused
    booking.errorCode = (refused && childOf(refused, "Error"))?.attributes.Code ?? ""
    const own = ids?.children.find((each) => each.attributes.ResID_Value !== booking.id)
    const ownRef = own?.attributes.ResID_Value
    if (ownRef !== undefined) booking.providerRef = ownRef
}
