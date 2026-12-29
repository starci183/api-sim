"use client"

import { mapSlot, slotOfSwr } from "@/hooks/slot"
import { useGetSimLogSwr, useGetSimViewsSwr, usePostSimReplaySwr } from "@/hooks/swr"
import { VENDOR_IDS, type VendorId } from "@/modules/config"
import type { DataSlot, SimulationDelivery, SimulationLogEntry, SimulationLogKind } from "@/modules/types"
import { isAccepted } from "./sim.shared"

/** One line of the log with the webhook behind it. */
export interface LoggedCall {
    readonly entry: SimulationLogEntry
    readonly delivery: SimulationDelivery | undefined
}

/** The log of one vendor or of all of them, newest first. */
export interface SimulationLogRead {
    readonly slot: DataSlot<ReadonlyArray<LoggedCall>>
    readonly reload: () => void
    readonly replay: (id: string) => void
    readonly isReplaying: boolean
}

/** The live log, joined with the webhooks behind its lines, and their replay. */
export const useSimulationLog = (
    vendor: VendorId | undefined,
    kind: SimulationLogKind | undefined,
): SimulationLogRead => {
    const log = useGetSimLogSwr(vendor, kind)
    const views = useGetSimViewsSwr(vendor === undefined ? VENDOR_IDS : [vendor])
    const replay = usePostSimReplaySwr()
    const deliveries = new Map(views.data?.flatMap((view) => view.deliveries.map((each) => [each.id, each] as const)))
    return {
        slot: mapSlot(slotOfSwr(log), (page) =>
            page.entries
                .map((entry) => ({
                    entry,
                    delivery: entry.deliveryId === null ? undefined : deliveries.get(entry.deliveryId),
                }))
                .reverse(),
        ),
        reload: () => void log.mutate(),
        replay: (id) => void isAccepted(replay.trigger(id)).then(() => Promise.all([log.mutate(), views.mutate()])),
        isReplaying: replay.isMutating,
    }
}
