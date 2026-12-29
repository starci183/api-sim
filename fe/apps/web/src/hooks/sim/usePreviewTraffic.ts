"use client"

import { useState } from "react"
import { mapSlot } from "@/hooks/slot"
import type { VendorId } from "@/modules/config"
import type { DataSlot, LogDetailView, NamedCall, SimulationLogEntry, TrafficRow } from "@/modules/types"
import { useLogDetail } from "./useLogDetail"
import { useLogWords } from "./useLogWords"
import { useProfiles } from "./useProfiles"
import { useSimulationLog, type LoggedCall } from "./useSimulationLog"
import { useVendorView } from "./useVendorView"
import { useWebhookWords } from "./useWebhookWords"

/** What the app received and sent, and the line that is looked at. */
export interface PreviewTrafficRead {
    readonly slot: DataSlot<ReadonlyArray<TrafficRow>>
    /** The line that is looked at: the newest until the reader chooses one. */
    readonly chosenId: string
    readonly choose: (id: string) => void
    readonly detail: LogDetailView | null
    readonly replay: (id: string) => void
    readonly isReplaying: boolean
    readonly reload: () => void
}

/** How many lines stand beside a phone; the log has them all. */
const SHOWN_LINES = 5

const isTraffic = ({ entry }: LoggedCall): boolean => entry.kind !== "control"

/** The name of a call of the app, or the call itself where the vendor's preview has no name for it. */
const callName = (entry: SimulationLogEntry, calls: ReadonlyArray<NamedCall>): string => {
    const [named] = calls
        .filter((call) => call.method === entry.method && entry.target.startsWith(call.path))
        .filter((call) => call.holds === undefined || `${entry.target} ${entry.requestBody}`.includes(call.holds))
        .toSorted(
            (one, other) =>
                Number(other.holds !== undefined) - Number(one.holds !== undefined) ||
                other.path.length - one.path.length,
        )
    return named?.label ?? `${entry.method} ${entry.target}`
}

/** The webhooks and the calls of one vendor in the order they happened, the newest first, in the reader's words. */
export const usePreviewTraffic = (vendor: VendorId, calls: ReadonlyArray<NamedCall>): PreviewTrafficRead => {
    const [chosen, setChosen] = useState("")
    const { view } = useVendorView(vendor)
    const { profiles } = useProfiles()
    const nameOf = useWebhookWords(vendor, view?.state, profiles)
    const words = useLogWords()
    const detailOf = useLogDetail()
    const log = useSimulationLog({ vendor, kind: undefined, query: "", isFailedOnly: false, line: 0 })

    const titleOf = ({ entry, delivery }: LoggedCall): string =>
        delivery === undefined ? callName(entry, calls) : nameOf({ delivery, entry, isEarlier: false }).title
    const rowOf = (call: LoggedCall): TrafficRow => {
        const { isFailure, label } = words.resultOf(call.entry, call.delivery)
        return {
            id: String(call.entry.sequence),
            title: titleOf(call),
            time: words.times.exact(call.entry.at),
            label,
            isFailure,
        }
    }
    const shown = mapSlot(log.slot, (calls) => calls.filter((call) => isTraffic(call)).slice(0, SHOWN_LINES))
    const lines = "items" in shown ? shown.items : undefined
    const open = lines?.find(({ entry }) => String(entry.sequence) === chosen) ?? lines?.[0]
    return {
        slot: mapSlot(shown, (read) => read.map((line) => rowOf(line))),
        chosenId: open === undefined ? "" : String(open.entry.sequence),
        choose: setChosen,
        detail: open === undefined ? null : detailOf(open),
        replay: log.replay,
        isReplaying: log.isReplaying,
        reload: log.reload,
    }
}
