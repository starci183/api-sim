import type { VendorId } from "@/modules/config"
import type { DeskReader } from "@/modules/types"
import { readDynamicsDesk } from "./dynamics365"

/** The desk of each vendor that has no phone: how its records are read. */
export const DESKS: Readonly<Partial<Record<VendorId, DeskReader>>> = { dynamics365: readDynamicsDesk }
