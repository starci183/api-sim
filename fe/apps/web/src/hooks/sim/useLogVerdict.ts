"use client"

import { useTranslations } from "next-intl"
import type { LogAdvice, SimulationDelivery, SimulationLogEntry } from "@/modules/types"
import { retriesRemaining } from "@/modules/simulation"
import { useLogWords } from "./useLogWords"

/** The words above the figures of an open line. */
export interface LogVerdict {
    /** How the line ended. */
    readonly causeOf: (entry: SimulationLogEntry) => string
    /** What happens next and how often the webhook went. */
    readonly followUpOf: (entry: SimulationLogEntry, delivery: SimulationDelivery | undefined, vendor: string) => string
    /** What to do about a webhook that did not arrive. */
    readonly adviceOf: (
        entry: SimulationLogEntry,
        delivery: SimulationDelivery | undefined,
        vendor: string,
    ) => LogAdvice | null
    /** What the list of tries does not show by itself. */
    readonly afterTriesOf: (
        entry: SimulationLogEntry,
        delivery: SimulationDelivery | undefined,
        vendor: string,
    ) => string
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
    const nextOf = (entry: SimulationLogEntry, delivery: SimulationDelivery | undefined): string => {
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
        const count = t("detail.triesSent", { sent })
        return delivery.scheduleIsPublished ? count : `${count} ${t("detail.guess", { vendor })}`
    }
    const adviceOf: LogVerdict["adviceOf"] = (entry, delivery, vendor) => {
        if (entry.kind !== "webhook" || !words.isFailure(entry)) return null
        if (delivery?.state === undefined || delivery.state === "delivered") return null
        const failure = entry.failure ?? "status"
        const names = { vendor, host: entry.target.split("/")[2] ?? entry.target }
        return { title: t(`detail.advice.${failure}.title`, names), text: t(`detail.advice.${failure}.text`, names) }
    }
    const afterTriesOf: LogVerdict["afterTriesOf"] = (entry, delivery, vendor) => {
        if (delivery?.nextAttemptAt !== null) return ""
        const guess = delivery.scheduleIsPublished ? "" : t("detail.guess", { vendor })
        return [nextOf(entry, delivery), guess].filter((each) => each !== "").join(" ")
    }
    return {
        adviceOf,
        afterTriesOf,
        causeOf,
        followUpOf: (entry, delivery, vendor) =>
            [nextOf(entry, delivery), triesOf(delivery, vendor)].filter((each) => each !== "").join(" "),
    }
}
