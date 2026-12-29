"use client"

import { useTranslations } from "next-intl"
import type { SimulationDelivery, SimulationLogEntry } from "@/modules/types"
import { retriesRemaining } from "@/modules/simulation"
import { useLogWords } from "./useLogWords"

/** The words above the figures of an open line: what happened, what happens next and how often it went. */
export interface LogVerdict {
    readonly verdictOf: (entry: SimulationLogEntry, delivery: SimulationDelivery | undefined) => string
    readonly triesOf: (delivery: SimulationDelivery | undefined, vendor: string) => string
}

/** The verdict of an open line. */
export const useLogVerdict = (): LogVerdict => {
    const t = useTranslations("app.log")
    const words = useLogWords()

    const causeOf = (entry: SimulationLogEntry): string => {
        const status = String(entry.status ?? "")
        if (entry.kind !== "webhook") {
            return t(entry.kind === "api" ? "detail.verdict.api" : "detail.verdict.control", { status })
        }
        if (!words.isFailure(entry)) return t("detail.verdict.accepted")
        return t(`detail.verdict.${entry.failure ?? "status"}`, { status })
    }
    const followUpOf = (entry: SimulationLogEntry, delivery: SimulationDelivery | undefined): string => {
        if (delivery === undefined || !words.isFailure(entry)) return ""
        if (delivery.nextAttemptAt !== null) {
            return t("detail.verdict.next", { time: words.times.short(delivery.nextAttemptAt) })
        }
        if (delivery.state === "failed") return t("detail.verdict.spent")
        return delivery.state === "delivered" ? t("detail.verdict.later") : ""
    }
    const triesOf = (delivery: SimulationDelivery | undefined, vendor: string): string => {
        if (delivery === undefined) return ""
        const sent = delivery.attempts.length
        const left = retriesRemaining(delivery)
        const isOpen = delivery.state === "waiting" || delivery.state === "sending"
        if (isOpen) {
            const key = delivery.scheduleIsPublished ? "detail.triesLeft" : "detail.triesLeftGuess"
            return t(key, { sent, left, vendor })
        }
        const count = t("detail.tries", { sent })
        return delivery.scheduleIsPublished ? count : `${count} ${t("detail.guess", { vendor })}`
    }
    return {
        verdictOf: (entry, delivery) =>
            [causeOf(entry), followUpOf(entry, delivery)].filter((each) => each !== "").join(" "),
        triesOf,
    }
}
