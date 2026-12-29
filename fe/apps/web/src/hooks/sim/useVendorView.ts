"use client"

import { slotOfSwr } from "@/hooks/slot"
import { useGetSimVendorViewSwr } from "@/hooks/swr"
import type { VendorId } from "@/modules/config"
import type { DataSlot, SimulationVendorView } from "@/modules/types"

/** What a screen knows about one vendor. */
export interface VendorViewRead {
    readonly view: SimulationVendorView | undefined
    readonly slot: DataSlot<SimulationVendorView>
    readonly reload: () => void
    /** Reads the vendor again and gives back what was read. */
    readonly refresh: () => Promise<SimulationVendorView | undefined>
}

/** One vendor's view, polled every second; a sample leaves the read out. */
export const useVendorView = (vendor: VendorId, isNeeded = true): VendorViewRead => {
    const read = useGetSimVendorViewSwr(vendor, isNeeded)
    return { view: read.data, slot: slotOfSwr(read), reload: () => void read.mutate(), refresh: () => read.mutate() }
}
