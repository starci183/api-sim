import type { VendorId } from "@/modules/config"
import type { DeskReader } from "@/modules/types"
import { readHaravanDesk } from "./haravan"
import { readSapoDesk } from "./sapo"
import { readDynamicsDesk } from "./dynamics365"

/** How the records of each vendor without a phone of its own are read. A vendor with an entry here has a desk. */
export const DESKS: Readonly<Partial<Record<VendorId, DeskReader>>> = {
    haravan: readHaravanDesk,
    sapo: readSapoDesk,
    dynamics365: readDynamicsDesk,
}
export { goToPage, openKind, openRow, screenOf, startPlace, stepBack, waitFor } from "./place"
