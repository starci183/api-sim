"use client"

import { useTranslations } from "next-intl"
import { mapSlot } from "@/hooks/slot"
import type { VendorId } from "@/modules/config"
import type { DataSlot, LogDetailView, LogRowView, SimulationLogKind } from "@/modules/types"
import { foldForSearch } from "@/modules/simulation"
import { useLogDetail } from "./useLogDetail"
import { useLogWords } from "./useLogWords"
import { useSimulationLog, type LoggedCall } from "./useSimulationLog"

/** What the reader asks the log for. The vendor and the kind narrow the read; the rest narrows the lines it gave. */
export interface LogQuery {
    readonly vendor: VendorId | undefined
    readonly kind: SimulationLogKind | undefined
    readonly query: string
    readonly isFailedOnly: boolean
    /** The sequence number of the open line, or an empty string. */
    readonly line: string
}

/** The lines the read gave and those that are left after the search. */
export interface LogLinesData {
    readonly rows: ReadonlyArray<LogRowView>
    readonly loaded: number
}

/** The lines of the log in the reader's words. */
export interface LogLinesRead {
    readonly slot: DataSlot<LogLinesData>
    /** The open line, or null while none is open or it is no longer kept. */
    readonly detail: LogDetailView | null
    readonly reload: () => void
    readonly replay: (id: string) => void
    readonly isReplaying: boolean
}

/** The last line of each webhook, the only one that says what happens to it next. */
const lastLinesOf = (calls: ReadonlyArray<LoggedCall>): ReadonlySet<number> => {
    const last = new Map<string, number>()
    for (const { entry } of calls.toReversed()) {
        if (entry.deliveryId !== null) last.set(entry.deliveryId, entry.sequence)
    }
    return new Set(last.values())
}

/** The log as the screen reads it: each line as a row, searched and narrowed to failures, and the one that is open. */
export const useLogLines = (query: LogQuery): LogLinesRead => {
    const t = useTranslations("app.log")
    const words = useLogWords()
    const detailOf = useLogDetail()
    const log = useSimulationLog(query.vendor, query.kind)

    const rowOf = ({ entry, delivery }: LoggedCall, isLast: boolean): LogRowView => ({
        id: String(entry.sequence),
        time: words.times.exact(entry.at),
        vendor: words.vendorIdOf(entry.vendor),
        vendorName: words.vendorNameOf(entry.vendor),
        kind: t(`kinds.${entry.kind}`),
        method: entry.method,
        target: entry.target,
        result: words.resultOf(entry, isLast ? delivery : undefined),
        duration: t("duration", { ms: entry.durationMs }),
    })
    const wanted = foldForSearch(query.query.trim())
    const isShown = ({ entry }: LoggedCall): boolean =>
        (!query.isFailedOnly || words.isFailure(entry)) && foldForSearch(entry.target).includes(wanted)
    const open =
        "items" in log.slot ? log.slot.items?.find((call) => String(call.entry.sequence) === query.line) : undefined
    return {
        slot: mapSlot(log.slot, (calls) => {
            const last = lastLinesOf(calls)
            return {
                rows: calls.filter((call) => isShown(call)).map((call) => rowOf(call, last.has(call.entry.sequence))),
                loaded: calls.length,
            }
        }),
        detail: open === undefined ? null : detailOf(open),
        reload: log.reload,
        replay: log.replay,
        isReplaying: log.isReplaying,
    }
}
