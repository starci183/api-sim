"use client"

import { useTranslations } from "next-intl"
import { usePutSimAppSwr } from "@/hooks/swr"
import { VENDORS, type VendorId } from "@/modules/config"
import type { SimulationAppChange } from "@/modules/types"
import { useSimulationWrite } from "./useSimulationWrite"
import { useVendorView } from "./useVendorView"

/** Saving the settings of one vendor. */
export interface VendorSettingsSave {
    readonly save: (change: SimulationAppChange) => Promise<boolean>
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
        save: async (change) => {
            const done = await write({
                vendor,
                run: () => put.trigger({ vendor, change }).then(() => true),
                failed: t("failed", { vendor: name }),
                done: t("saved", { vendor: name }),
            })
            reload()
            return done === true
        },
        isPending: put.isMutating,
    }
}
