"use client"

import { slotOfSwr } from "@/hooks/slot"
import {
    useGetSimLogSwr,
    useGetSimOriginsSwr,
    useGetSimVendorsSwr,
    useGetSimViewsSwr,
    usePostSimReplaySwr,
    usePutSimModeSwr,
} from "@/hooks/swr"
import { VENDOR_IDS, type VendorId } from "@/modules/config"
import type { DataSlot, SimulationDelivery, SimulationLogEntry, SimulationVendorSummary } from "@/modules/types"
import { latestDeliveryOf } from "@/modules/simulation"
import { isAccepted } from "./sim.shared"

/** One vendor with the newest of its webhooks. */
export interface OverviewVendorRead {
    readonly id: VendorId
    readonly summary: SimulationVendorSummary
    readonly latest: SimulationDelivery | undefined
}

/** What an app has done with the simulator so far: the three things connecting it takes. */
export interface OverviewProgress {
    /** The first call of the app to a vendor that the kept log holds. */
    readonly firstCall: SimulationLogEntry | undefined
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
    entry.kind === "control" && VENDOR_IDS.some((id) => entry.target.startsWith(`/_sim/${id}/`))

/** The vendors, their webhooks, the steps still open, and the two commands the overview gives. */
export const useOverview = (): OverviewRead => {
    const vendors = useGetSimVendorsSwr()
    const origins = useGetSimOriginsSwr()
    const views = useGetSimViewsSwr(VENDOR_IDS)
    const log = useGetSimLogSwr(undefined, undefined)
    const replay = usePostSimReplaySwr()
    const mode = usePutSimModeSwr()

    const readOf = (summary: SimulationVendorSummary): ReadonlyArray<OverviewVendorRead> => {
        const id = VENDOR_IDS.find((each) => each === summary.id)
        if (id === undefined) return []
        const view = views.data?.find((each) => each.id === id)
        return [{ id, summary, latest: view === undefined ? undefined : latestDeliveryOf(view.deliveries) }]
    }
    const progressOf = (): OverviewProgress | undefined => {
        if (vendors.data === undefined || views.data === undefined) return undefined
        if (log.data === undefined) return undefined
        return {
            firstCall: log.data.entries.find((entry) => entry.kind === "api"),
            webhookVendor: VENDOR_IDS.find((id) =>
                vendors.data?.some((each) => each.id === id && each.webhookUrl !== ""),
            ),
            isTried:
                log.data.entries.some((entry) => isVendorAction(entry)) ||
                views.data.some((view) => view.deliveries.length > 0),
        }
    }
    // The table waits for the webhooks too, so a row never says "none sent" before they are read.
    const joined = slotOfSwr({
        data: views.data === undefined ? undefined : vendors.data?.flatMap((summary) => readOf(summary)),
        error: vendors.error ?? views.error,
    })
    return {
        slot: joined,
        progress: progressOf(),
        origins: origins.data,
        replay: (id) => void isAccepted(replay.trigger(id)).then(() => views.mutate()),
        isReplaying: replay.isMutating,
        restore: (vendor) =>
            void isAccepted(mode.trigger({ vendor, change: { mode: "normal" } })).then(() => vendors.mutate()),
        isRestoring: mode.isMutating,
        reload: () => {
            void vendors.mutate()
            void views.mutate()
            void origins.mutate()
        },
    }
}
