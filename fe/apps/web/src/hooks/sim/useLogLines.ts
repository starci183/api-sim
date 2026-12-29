"use client"

import { useTranslations } from "next-intl"
import { mapSlot } from "@/hooks/slot"
import type { VendorId } from "@/modules/config"
import type { DataSlot, LogDetailView, LogRowView, SimulationLogKind } from "@/modules/types"
import { useLogDetail } from "./useLogDetail"
import { useLogWords } from "./useLogWords"
import { useSettled } from "./useSettled"
import { useSimulationLog, type LoggedCall } from "./useSimulationLog"

/** What the reader asks the log for; the server narrows the lines by all of it. */
export interface LogQuery {
    readonly vendor: VendorId | undefined
    readonly kind: SimulationLogKind | undefined
    readonly query: string
    readonly isFailedOnly: boolean
    /** The sequence number of the open line, or an empty string. */
    readonly line: string
}

/** The lines of the log, as rows. */
export interface LogLinesData {
    readonly rows: ReadonlyArray<LogRowView>
}

/** The lines of the log in the reader's words. */
export interface LogLinesRead {
    readonly slot: DataSlot<LogLinesData>
    /** False while the lines shown are those of the question before this one. */
    readonly isSettled: boolean
    /** The open line, or null while none is open or it is being read. */
    readonly detail: LogDetailView | null
    /** True where the server no longer has the line the address names. */
    readonly isGone: boolean
    readonly hasOlder: boolean
    readonly isLoadingOlder: boolean
    readonly loadOlder: () => void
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

/** The log as the screen reads it: each line as a row, and the one that is open. */
export const useLogLines = (query: LogQuery): LogLinesRead => {
    const t = useTranslations("app.log")
    const words = useLogWords()
    const detailOf = useLogDetail()
    const asked = useSettled(query.query.trim())
    const log = useSimulationLog({
        vendor: query.vendor,
        kind: query.kind,
        query: asked,
        isFailedOnly: query.isFailedOnly,
        line: Number.parseInt(query.line, 10) || 0,
    })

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
    return {
        slot: mapSlot(log.slot, (calls) => {
            const last = lastLinesOf(calls)
            return { rows: calls.map((call) => rowOf(call, last.has(call.entry.sequence))) }
        }),
        isSettled: log.isSettled,
        detail: log.open === undefined ? null : detailOf(log.open),
        isGone: log.isGone,
        hasOlder: log.hasOlder,
        isLoadingOlder: log.isLoadingOlder,
        loadOlder: log.loadOlder,
        reload: log.reload,
        replay: log.replay,
        isReplaying: log.isReplaying,
    }
}
