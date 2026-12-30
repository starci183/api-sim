import type { VendorId } from "@/modules/config"
import type { DeskReader } from "@/modules/types"
import { readAgodaDesk } from "./agoda"
import { readExpediaDesk } from "./expedia"
import { readBookingDesk } from "./booking"
import { readDynamicsDesk } from "./dynamics365"
import { readTravelokaDesk } from "./traveloka"
import { readTripDesk } from "./trip"
import { readKiotVietDesk } from "./kiotviet"
import { readHaravanDesk } from "./haravan"
import { readSapoDesk } from "./sapo"
import { readMisaDesk } from "./misa"

/** How the records of each vendor without a phone of its own are read. A vendor with an entry here has a desk. */
export const DESKS: Readonly<Partial<Record<VendorId, DeskReader>>> = {
    dynamics365: readDynamicsDesk,
    agoda: readAgodaDesk,
    expedia: readExpediaDesk,
    trip: readTripDesk,
    traveloka: readTravelokaDesk,
    booking: readBookingDesk,
    kiotviet: readKiotVietDesk,
    haravan: readHaravanDesk,
    sapo: readSapoDesk,
    misa: readMisaDesk,
}
export { paneAfterJob } from "./pane"
export { goToPage, openKind, openRow, screenOf, startPlace, stepBack, waitFor } from "./place"
