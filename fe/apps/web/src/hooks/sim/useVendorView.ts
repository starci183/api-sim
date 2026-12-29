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
}

/** One vendor's view, polled every second. */
export const useVendorView = (vendor: VendorId): VendorViewRead => {
    const read = useGetSimVendorViewSwr(vendor)
    return { view: read.data, slot: slotOfSwr(read), reload: () => void read.mutate() }
}
