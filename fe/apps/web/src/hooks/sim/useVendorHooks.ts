"use client"

import { mapSlot } from "@/hooks/slot"
import type { VendorId } from "@/modules/config"
import { registeredHooksOf } from "@/modules/simulation"
import type { DataSlot, RegisteredHook } from "@/modules/types"
import { useVendorView } from "./useVendorView"

/** The registrations of one vendor and the way to read them again. */
export interface VendorHooksRead {
    readonly slot: DataSlot<ReadonlyArray<RegisteredHook>>
    readonly reload: () => void
}

/** The webhook addresses the app registered by call at one vendor. */
export const useVendorHooks = (vendor: VendorId): VendorHooksRead => {
    const { slot, reload } = useVendorView(vendor)
    return { slot: mapSlot(slot, (read) => registeredHooksOf(read.state)), reload }
}
