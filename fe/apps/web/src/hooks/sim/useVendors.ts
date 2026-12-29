"use client"

import { slotOfSwr } from "@/hooks/slot"
import { useGetSimOriginsSwr, useGetSimVendorsSwr } from "@/hooks/swr"
import type { DataSlot, SimulationVendorSummary } from "@/modules/types"

/** The vendor list and the table of replaced hosts. */
export interface VendorsRead {
    readonly slot: DataSlot<ReadonlyArray<SimulationVendorSummary>>
    /** The origins map as text to copy, empty until it is read. */
    readonly origins: string
    readonly reload: () => void
}

/** Every vendor and the origins map. */
export const useVendors = (): VendorsRead => {
    const vendors = useGetSimVendorsSwr()
    const origins = useGetSimOriginsSwr()
    return {
        slot: slotOfSwr(vendors),
        origins: origins.data === undefined ? "" : JSON.stringify(origins.data, null, 4),
        reload: () => {
            void vendors.mutate()
            void origins.mutate()
        },
    }
}
