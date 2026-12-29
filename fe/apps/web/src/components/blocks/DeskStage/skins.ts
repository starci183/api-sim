import type { VendorId } from "@/modules/config"
import { MISA_SKIN } from "@/components/composites/MisaWindow"
import type { DeskSkin } from "@/modules/types"

/** The vendor's own look of each desk that has one; without one the shared desk is drawn. */
export const DESK_SKINS: Readonly<Partial<Record<VendorId, DeskSkin>>> = { misa: MISA_SKIN }
