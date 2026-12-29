"use client"

import type { VendorId } from "@/modules/config"
import { useVendorView } from "./useVendorView"

/** True when the simulator does not answer for a vendor: its page says so once, and the parts of the page stand aside. */
export const useIsVendorDown = (vendor: VendorId): boolean => useVendorView(vendor).slot.isError === true
