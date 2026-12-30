"use client"

import { useTranslations } from "next-intl"
import { usePostSimActionSwr } from "@/hooks/swr"
import type { VendorId } from "@/modules/config"
import type { SimulationActionBody, SimulationActionOutcome } from "@/modules/types"
import { useCurrentProfile } from "./useCurrentProfile"
import { useSimulationWrite } from "./useSimulationWrite"
import { useVendorView } from "./useVendorView"

/** Doing something on a vendor's phone. */
export interface VendorDeed {
    /** Does one action as the played person and reads the vendor again; answers nothing when it was not done, which is said. */
    readonly run: (action: string, body: SimulationActionBody) => Promise<SimulationActionOutcome | undefined>
    readonly isPending: boolean
}

/** What a phone and the quick phrases beside it do at one vendor, always as the person who is played now. */
export const useVendorDeed = (vendor: VendorId, isNeeded = true): VendorDeed => {
    const t = useTranslations("workbench.stage")
    const { profile } = useCurrentProfile()
    const { refresh } = useVendorView(vendor, isNeeded)
    const post = usePostSimActionSwr()
    const write = useSimulationWrite()
    return {
        run: async (action, body) => {
            if (profile === undefined) return undefined
            const outcome = await write({
                vendor,
                run: () =>
                    post.trigger({
                        path: `/_sim/${vendor}/${action}`,
                        // a transfer names no person, and the action refuses a field it does not know
                        body: vendor === "sepay" ? body : { profileId: profile.id, ...body },
                    }),
                failed: t("failed"),
            })
            await refresh()
            return outcome
        },
        isPending: post.isMutating,
    }
}
