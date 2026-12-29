"use client"

import { useGetSimVendorsSwr } from "@/hooks/swr"
import type { SimulationVendorSummary } from "@/modules/types"

const NONE: ReadonlyArray<SimulationVendorSummary> = []

/** What the vendors are set to, read only while somebody looks; empty until it is read, and when it cannot be. */
export const useVendorStates = (isLooking: boolean): ReadonlyArray<SimulationVendorSummary> =>
    useGetSimVendorsSwr(isLooking).data ?? NONE
