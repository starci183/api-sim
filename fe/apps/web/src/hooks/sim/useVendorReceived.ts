"use client"

import { mapSlot } from "@/hooks/slot"
import { useGetSimLogSwr } from "@/hooks/swr"
import { useVendorSilenceStore } from "@/hooks/zustand/vendor-silence"
import { VENDORS, type VendorId } from "@/modules/config"
import type { ReceivedSlot, SimulationVendorView } from "@/modules/types"
import { useUnsentTransfers } from "./useUnsentTransfers"
import { useVendorView } from "./useVendorView"
import { useWebhookReplay } from "./useWebhookReplay"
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

/** True when a vendor sends to the one address of its settings: Google and KiotViet are told theirs by call. */
const sendsToSettings = (vendor: VendorId): boolean => vendor !== "google" && !VENDORS[vendor].registersWebhooksByCall

/** The webhooks of one vendor as they were sent, with what the app answered, and sending the newest again. */
export const useVendorReceived = (vendor: VendorId): VendorReceivedRead => {
    const { view, slot, reload } = useVendorView(vendor)
    const log = useGetSimLogSwr(vendor, "webhook")
    const { latestOf, rowOf } = useWebhookViews(vendor, view?.state, log.data?.entries)
    const unsentOf = useUnsentTransfers()
    const { replay, isReplaying } = useWebhookReplay(async () => {
        await log.mutate()
        reload()
    })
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
    return {
        slot: isLogRead ? mapSlot(slot, dataOf) : { isLoading: true },
        replay: (id) => replay(id, vendor),
        isReplaying,
        reload,
    }
}
