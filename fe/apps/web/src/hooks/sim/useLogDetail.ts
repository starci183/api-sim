"use client"

import { useTranslations } from "next-intl"
import type { LogDetailView } from "@/modules/types"
import { useLogParts } from "./useLogParts"
import { useLogTries } from "./useLogTries"
import { useLogVerdict } from "./useLogVerdict"
import { useLogWords } from "./useLogWords"
import type { LoggedCall } from "./useSimulationLog"

/** The line that stands open, in the reader's words. */
export const useLogDetail = (): ((call: LoggedCall) => LogDetailView) => {
    const t = useTranslations("app.log")
    const modes = useTranslations("app.modes")
    const words = useLogWords()
    const verdict = useLogVerdict()
    const triesOf = useLogTries()
    const partsOf = useLogParts()

    return ({ entry, delivery }) => {
        const vendor = words.vendorNameOf(entry.vendor)
        return {
            when: t("detail.when", { vendor, time: words.times.exact(entry.at), date: words.times.day(entry.at) }),
            isFailure: words.isFailure(entry),
            cause: verdict.causeOf(entry),
            followUp: verdict.followUpOf(entry, delivery, vendor),
            replayId: delivery?.id ?? "",
            advice: verdict.adviceOf(entry, delivery, vendor),
            afterTries: verdict.afterTriesOf(entry, delivery, vendor),
            tries: triesOf(delivery, vendor),
            facts: [
                ...(words.isFailure(entry)
                    ? []
                    : [{ id: "result", term: t("detail.result"), description: verdict.causeOf(entry) }]),
                { id: "target", term: t("detail.target"), description: `${entry.method} ${entry.target}` },
                { id: "duration", term: t("detail.duration"), description: t("duration", { ms: entry.durationMs }) },
                { id: "mode", term: t("detail.mode", { vendor }), description: modes(entry.mode) },
                ...(entry.note === undefined ? [] : [{ id: "note", term: t("detail.note"), description: entry.note }]),
            ],
            parts: partsOf(entry),
        }
    }
}
