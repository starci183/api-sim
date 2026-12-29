"use client"

import { useTranslations } from "next-intl"
import { mapSlot } from "@/hooks/slot"
import { useGetSimLogSwr, usePostSimReplaySwr } from "@/hooks/swr"
import { useVendorSilenceStore } from "@/hooks/zustand/vendor-silence"
import { VENDOR_NAMES, type VendorId } from "@/modules/config"
import type { ReceivedSlot, SimulationVendorView } from "@/modules/types"
import { useSimulationWrite } from "./useSimulationWrite"
import { useUnsentTransfers } from "./useUnsentTransfers"
import { useVendorView } from "./useVendorView"
import { useWebhookViews } from "./useWebhookViews"

/** The right side of the workbench: what the app under test received. */
export interface VendorReceivedRead {
    readonly slot: ReceivedSlot
    readonly replay: (id: string) => void
    readonly isReplaying: boolean
    readonly reload: () => void
}

/** How many webhooks stand under the newest one; the log has them all. */
const EARLIER_ROWS = 5

/** True for a vendor that sends to the address of its settings; Google sends where the app asked it to. */
const sendsToSettings = (vendor: VendorId): boolean => vendor !== "google"

/** The webhooks of one vendor as they were sent, with what the app answered, and sending the newest again. */
export const useVendorReceived = (vendor: VendorId): VendorReceivedRead => {
    const t = useTranslations("workbench.received")
    const { view, slot, reload } = useVendorView(vendor)
    const log = useGetSimLogSwr(vendor, "webhook")
    const { latestOf, rowOf } = useWebhookViews(vendor, view?.state, log.data?.entries)
    const unsentOf = useUnsentTransfers()
    const post = usePostSimReplaySwr()
    const write = useSimulationWrite()
    const silentAfter = useVendorSilenceStore((state) => state.silentAfter[vendor])
    const isLogRead = log.data !== undefined || log.error !== undefined

    const dataOf = (read: SimulationVendorView) => {
        const newest = read.deliveries.toReversed()
        const hasNoAddress = sendsToSettings(vendor) && read.settings.webhookUrl === ""
        const [latest] = newest
        // the last action made no webhook, and none has come since
        const isSilent = latest !== undefined && latest.id === silentAfter
        const isLatestApart = !hasNoAddress && !isSilent
        return {
            latest: isLatestApart && latest !== undefined ? latestOf(latest) : null,
            isSilent,
            earlier: newest.slice(isLatestApart ? 1 : 0, EARLIER_ROWS + 1).map((each) => rowOf(each)),
            unsent: vendor === "sepay" && hasNoAddress ? unsentOf(read.state) : [],
            hasNoAddress,
        }
    }
    const replay = async (id: string): Promise<void> => {
        await write({ run: () => post.trigger(id), failed: t("replayFailed", { vendor: VENDOR_NAMES[vendor] }) })
        await log.mutate()
        reload()
    }
    return {
        slot: isLogRead ? mapSlot(slot, dataOf) : { isLoading: true },
        replay: (id) => void replay(id),
        isReplaying: post.isMutating,
        reload,
    }
}
