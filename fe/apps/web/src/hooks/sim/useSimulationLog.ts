"use client"

import { mapSlot, slotOfSwr } from "@/hooks/slot"
import { useGetSimLogLineSwr, useGetSimLogSwr, useGetSimViewsSwr } from "@/hooks/swr"
import { API_VENDOR_IDS, type VendorId } from "@/modules/config"
import type { DataSlot, SimulationDelivery, SimulationLogEntry, SimulationLogKind } from "@/modules/types"
import { useWebhookReplay } from "./useWebhookReplay"

/** One line of the log with the webhook behind it. */
export interface LoggedCall {
    readonly entry: SimulationLogEntry
    readonly delivery: SimulationDelivery | undefined
}

/** What the server is asked for, and the line that stands open. */
export interface SimulationLogAsk {
    readonly vendor: VendorId | undefined
    readonly kind: SimulationLogKind | undefined
    readonly query: string
    readonly isFailedOnly: boolean
    /** True for the log page, which lists the lines of every shop. */
    readonly isEveryShop?: boolean
    /** The id of the open line, or an empty string while none is. */
    readonly line: string
}

/** The log of one vendor or of all of them, newest first. */
export interface SimulationLogRead {
    readonly slot: DataSlot<ReadonlyArray<LoggedCall>>
    /** False while the lines shown are those of the question before this one. */
    readonly isSettled: boolean
    /** The open line, also one the filters leave out; nothing while it is read. */
    readonly open: LoggedCall | undefined
    /** True where the server no longer has the line the address names. */
    readonly isGone: boolean
    readonly hasOlder: boolean
    readonly isLoadingOlder: boolean
    readonly loadOlder: () => void
    readonly reload: () => void
    readonly replay: (id: string) => void
    readonly isReplaying: boolean
}

/** The live log, joined with the webhooks behind its lines, and their replay. */
export const useSimulationLog = (ask: SimulationLogAsk): SimulationLogRead => {
    const log = useGetSimLogSwr(ask.vendor, ask.kind, {
        query: ask.query,
        isFailedOnly: ask.isFailedOnly,
        isEveryShop: ask.isEveryShop === true,
    })
    const held = log.data?.entries.find((entry) => entry.id === ask.line)
    const isOutside = ask.line !== "" && log.data !== undefined && held === undefined
    const linked = useGetSimLogLineSwr(isOutside ? ask.line : "")
    const views = useGetSimViewsSwr(ask.vendor === undefined || isOutside ? API_VENDOR_IDS : [ask.vendor])
    const { replay, isReplaying } = useWebhookReplay(() => Promise.all([log.mutate(), views.mutate()]))
    const deliveries = new Map(views.data?.flatMap((view) => view.deliveries.map((each) => [each.id, each] as const)))
    const callOf = (entry: SimulationLogEntry): LoggedCall => ({
        entry,
        delivery: entry.deliveryId === null ? undefined : deliveries.get(entry.deliveryId),
    })
    const entry = held ?? (isOutside ? linked.data : undefined)
    return {
        slot: mapSlot(slotOfSwr(log), (page) => page.entries.map((each) => callOf(each)).reverse()),
        isSettled: !log.isLoading,
        open: entry === undefined || entry === null ? undefined : callOf(entry),
        isGone: isOutside && linked.data === null,
        hasOlder: log.hasOlder,
        isLoadingOlder: log.isLoadingOlder,
        loadOlder: log.loadOlder,
        reload: () => void log.mutate(),
        replay: (id) => {
            const vendor = API_VENDOR_IDS.find((each) => each === deliveries.get(id)?.vendor)
            if (vendor !== undefined) replay(id, vendor)
        },
        isReplaying,
    }
}
