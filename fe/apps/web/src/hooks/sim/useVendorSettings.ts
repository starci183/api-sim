"use client"

import { useGetSimVendorViewSwr, usePutSimAppSwr } from "@/hooks/swr"
import type { VendorId } from "@/modules/config"
import type { SimulationAppChange, SimulationProblem } from "@/modules/types"
import { isAccepted, toProblem } from "./sim.shared"

/** Saving the settings of one vendor. */
export interface VendorSettingsSave {
    readonly save: (change: SimulationAppChange) => Promise<boolean>
    readonly isPending: boolean
    readonly problem: SimulationProblem | null
}

/** Saves the webhook address and the test values of one vendor. */
export const useVendorSettings = (vendor: VendorId): VendorSettingsSave => {
    const view = useGetSimVendorViewSwr(vendor)
    const put = usePutSimAppSwr()
    return {
        save: async (change) => {
            const done = await isAccepted(put.trigger({ vendor, change }))
            await view.mutate()
            return done
        },
        isPending: put.isMutating,
        problem: toProblem(put.error),
    }
}
