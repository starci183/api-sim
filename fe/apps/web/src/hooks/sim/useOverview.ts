"use client"

import { useTranslations } from "next-intl"
import { slotOfSwr } from "@/hooks/slot"
import {
    useGetSimLogSwr,
    useGetSimOriginsSwr,
    useGetSimVendorsSwr,
    useGetSimViewsSwr,
    usePutSimModeSwr,
} from "@/hooks/swr"
import { API_VENDOR_IDS, type VendorId } from "@/modules/config"
import type { DataSlot, SimulationDelivery, SimulationLogEntry, SimulationVendorSummary } from "@/modules/types"
import { latestDeliveryOf } from "@/modules/simulation"
import { useSimulationWrite } from "./useSimulationWrite"
import { useWebhookReplay } from "./useWebhookReplay"

/** One vendor with the newest of its webhooks. */
export interface OverviewVendorRead {
    readonly id: VendorId
    readonly summary: SimulationVendorSummary
    readonly latest: SimulationDelivery | undefined
}

/** What an app has done with the simulator so far: the three things connecting it takes. */
export interface OverviewProgress {
    /** The latest call of the app to a vendor that the log holds. */
    readonly latestCall: SimulationLogEntry | undefined
    /** The first vendor with a webhook address. */
    readonly webhookVendor: VendorId | undefined
    /** True once an action was pressed on a vendor screen or a webhook went out. */
    readonly isTried: boolean
}

/** Everything the overview reads and does. */
export interface OverviewRead {
    readonly slot: DataSlot<ReadonlyArray<OverviewVendorRead>>
    /** Nothing until the log is read. */
    readonly progress: OverviewProgress | undefined
    /** The table of real hosts, or nothing until it is read. */
    readonly origins: Readonly<Record<string, string>> | undefined
    readonly replay: (id: string) => void
    readonly isReplaying: boolean
    /** Puts a vendor back to its normal mode. */
    readonly restore: (vendor: VendorId) => void
    readonly isRestoring: boolean
    readonly reload: () => void
}

const isVendorAction = (entry: SimulationLogEntry): boolean =>
    API_VENDOR_IDS.some((id) => entry.target.startsWith(`/_sim/${id}/`))

/** The vendors, their webhooks, the steps still open, and the two commands the overview gives. */
export const useOverview = (): OverviewRead => {
    const vendors = useGetSimVendorsSwr()
    const origins = useGetSimOriginsSwr()
    const views = useGetSimViewsSwr(API_VENDOR_IDS)
    // each kind for itself: among the newest lines of all kinds a call is soon pushed out by what came after it
    const calls = useGetSimLogSwr(undefined, "api")
    const actions = useGetSimLogSwr(undefined, "control")
    const { replay, isReplaying } = useWebhookReplay(() => views.mutate())
    const write = useSimulationWrite()
    const t = useTranslations("workbench.scenario")
    const mode = usePutSimModeSwr()

    const readOf = (summary: SimulationVendorSummary): ReadonlyArray<OverviewVendorRead> => {
        const id = API_VENDOR_IDS.find((each) => each === summary.id)
        if (id === undefined) return []
        const view = views.data?.find((each) => each.id === id)
        return [{ id, summary, latest: view === undefined ? undefined : latestDeliveryOf(view.deliveries) }]
    }
    const progressOf = (): OverviewProgress | undefined => {
        if (vendors.data === undefined || views.data === undefined) return undefined
        if (calls.data === undefined || actions.data === undefined) return undefined
        return {
            latestCall: calls.data.entries.at(-1),
            webhookVendor: API_VENDOR_IDS.find((id) =>
                vendors.data?.some((each) => each.id === id && each.webhookUrl !== ""),
            ),
            isTried:
                actions.data.entries.some((entry) => isVendorAction(entry)) ||
                views.data.some((view) => view.deliveries.length > 0),
        }
    }
    // The table waits for the webhooks too, so a row never says "none sent" before they are read.
    const joined = slotOfSwr({
        data: views.data === undefined ? undefined : vendors.data?.flatMap((summary) => readOf(summary)),
        error: vendors.error ?? views.error,
    })
    const restore = async (vendor: VendorId): Promise<void> => {
        await write({ run: () => mode.trigger({ vendor, change: { mode: "normal" } }), failed: t("failed") })
        await vendors.mutate()
    }
    return {
        slot: joined,
        progress: progressOf(),
        origins: origins.data,
        replay: (id) => {
            const sender = views.data?.find((view) => view.deliveries.some((each) => each.id === id))
            const vendor = API_VENDOR_IDS.find((each) => each === sender?.id)
            if (vendor !== undefined) replay(id, vendor)
        },
        isReplaying,
        restore: (vendor) => void restore(vendor),
        isRestoring: mode.isMutating,
        reload: () => {
            void vendors.mutate()
            void views.mutate()
            void origins.mutate()
        },
    }
}
