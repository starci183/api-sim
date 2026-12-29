"use client"

import { useFormatter, useTranslations } from "next-intl"
import { mapSlot } from "@/hooks/slot"
import { VENDOR_IDS, VENDOR_NAMES, type VendorId } from "@/modules/config"
import type { DataSlot, LogBlock, LogFact, LogLineView, SimulationHeaders, SimulationLogKind } from "@/modules/types"
import { useSimulationLog, type LoggedCall } from "./useSimulationLog"

const headerText = (headers: SimulationHeaders): string =>
    Object.entries(headers)
        .map(([name, value]) => `${name}: ${value}`)
        .join("\n")

interface Laid {
    readonly code: string
    readonly language: string
}

/** A JSON body laid out; anything else as it came. */
const pretty = (body: string): Laid => {
    try {
        return { code: JSON.stringify(JSON.parse(body), null, 2), language: "json" }
    } catch {
        return { code: body, language: "text" }
    }
}

const vendorName = (vendor: string): string =>
    VENDOR_IDS.flatMap((id) => (id === vendor ? [VENDOR_NAMES[id]] : []))[0] ?? vendor

/** The lines of the log in the reader's words. */
export interface LogLinesRead {
    readonly slot: DataSlot<ReadonlyArray<LogLineView>>
    readonly reload: () => void
    readonly replay: (id: string) => void
    readonly isReplaying: boolean
}

/** The log as the screen reads it: each call with its bodies, signed text, failure and next retry. */
export const useLogLines = (vendor: VendorId | undefined, kind: SimulationLogKind | undefined): LogLinesRead => {
    const t = useTranslations("app.log")
    const modes = useTranslations("app.modes")
    const format = useFormatter()
    const log = useSimulationLog(vendor, kind)
    const time = (at: string): string => format.dateTime(new Date(at), { timeStyle: "medium" })

    const retryFacts = ({ delivery }: LoggedCall): ReadonlyArray<LogFact> => {
        if (delivery === undefined) return []
        const next = delivery.nextAttemptAt
        return [
            { id: "state", term: t("deliveryState"), description: t(`states.${delivery.state}`) },
            { id: "tries", term: t("tries"), description: String(delivery.attempts.length) },
            ...(next === null ? [] : [{ id: "next", term: t("nextTry"), description: time(next) }]),
            ...(delivery.scheduleIsPublished
                ? []
                : [{ id: "guess", term: t("schedule"), description: t("scheduleGuess") }]),
        ]
    }
    const lineOf = (call: LoggedCall): LogLineView => {
        const { entry, delivery } = call
        const blocks: ReadonlyArray<Omit<LogBlock, "title">> = [
            { id: "requestHeaders", code: headerText(entry.requestHeaders), language: "text" },
            { id: "requestBody", ...pretty(entry.requestBody) },
            { id: "signedText", code: entry.signedText ?? "", language: "text" },
            { id: "responseHeaders", code: headerText(entry.responseHeaders), language: "text" },
            { id: "responseBody", ...pretty(entry.responseBody) },
        ]
        return {
            id: String(entry.sequence),
            title: [
                time(entry.at),
                ...(vendor === undefined ? [vendorName(entry.vendor)] : []),
                t(`kinds.${entry.kind}`),
                `${entry.method} ${entry.target}`,
                entry.status === null ? t("noStatus") : String(entry.status),
                t("duration", { ms: entry.durationMs }),
            ].join(" · "),
            reason: entry.failure === null ? "" : t(`failures.${entry.failure}`),
            facts: [{ id: "mode", term: t("mode"), description: modes(entry.mode) }, ...retryFacts(call)],
            blocks: blocks
                .filter((block) => block.code !== "")
                .map((block) => ({ ...block, title: t(`blocks.${block.id}`) })),
            replayId: delivery?.id ?? "",
        }
    }
    return {
        slot: mapSlot(log.slot, (calls) => calls.map((call) => lineOf(call))),
        reload: log.reload,
        replay: log.replay,
        isReplaying: log.isReplaying,
    }
}
