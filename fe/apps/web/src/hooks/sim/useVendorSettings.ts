"use client"

import { useTranslations } from "next-intl"
import { usePutSimAppSwr } from "@/hooks/swr"
import { VENDORS, type VendorId } from "@/modules/config"
import type { SimulationAppChange, SimulationProblem } from "@/modules/types"
import { toProblem } from "./sim.shared"
import { useSimulationWrite } from "./useSimulationWrite"
import { useVendorView } from "./useVendorView"

/** Saving the settings of one vendor. */
export interface VendorSettingsSave {
    /** A failure is also handed to `refused`, for a form that says it at its field. */
    readonly save: (change: SimulationAppChange, refused?: (problem: SimulationProblem) => void) => Promise<boolean>
    readonly isPending: boolean
}

/** Saves the webhook address and the test values of one vendor, and says whether they were saved. */
export const useVendorSettings = (vendor: VendorId): VendorSettingsSave => {
    const t = useTranslations("workbench.settings")
    const { reload } = useVendorView(vendor)
    const put = usePutSimAppSwr()
    const write = useSimulationWrite()
    const name = VENDORS[vendor].name
    return {
        save: async (change, refused) => {
            const done = await write({
                vendor,
                run: () =>
                    put.trigger({ vendor, change }).then(
                        () => true,
                        (error: unknown) => {
                            const problem = toProblem(error)
                            if (problem !== null) refused?.(problem)
                            throw error
                        },
                    ),
                failed: t("failed", { vendor: name }),
                done: t("saved", { vendor: name }),
            })
            reload()
            return done === true
        },
        isPending: put.isMutating,
    }
}
