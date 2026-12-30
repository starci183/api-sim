"use client"

import { useTranslations } from "next-intl"
import type { LogDetailView } from "@/modules/types"
import { useLogFolds } from "./useLogFolds"
import { useLogVerdict } from "./useLogVerdict"
import { useLogWords } from "./useLogWords"
import type { LoggedCall } from "./useSimulationLog"

/** The line that stands open, in the reader's words. */
export const useLogDetail = (): ((call: LoggedCall) => LogDetailView) => {
    const t = useTranslations("app.log")
    const modes = useTranslations("app.modes")
    const words = useLogWords()
    const verdict = useLogVerdict()
    const foldsOf = useLogFolds()

    return ({ entry, delivery }) => {
        const vendor = words.vendorNameOf(entry.vendor)
        return {
            title: t("detail.title", { vendor, kind: t(`kindsInline.${entry.kind}`) }),
            when: t("detail.when", { time: words.times.exact(entry.at), date: words.times.day(entry.at) }),
            verdict: verdict.verdictOf(entry, delivery),
            tries: verdict.triesOf(delivery, vendor),
            replayId: delivery?.id ?? "",
            isReplayMain: delivery !== undefined && delivery.state !== "delivered",
            facts: [
                { id: "target", term: t("detail.target"), description: `${entry.method} ${entry.target}` },
                { id: "duration", term: t("columns.duration"), description: t("duration", { ms: entry.durationMs }) },
                { id: "mode", term: t("detail.mode", { vendor }), description: modes(entry.mode) },
                ...(entry.note === undefined ? [] : [{ id: "note", term: t("detail.note"), description: entry.note }]),
            ],
            folds: foldsOf(entry),
            openFolds: entry.kind === "webhook" || words.isFailure(entry) ? ["response"] : [],
        }
    }
}
