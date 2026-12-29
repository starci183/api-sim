"use client"

import { useTranslations } from "next-intl"
import { VENDOR_COMPANIES, type VendorId } from "@/modules/config"
import { lastAttemptOf, retriesRemaining } from "@/modules/simulation"
import type { SimulationDelivery, WebhookFailureView, WebhookResult, WebhookTry } from "@/modules/types"
import { useLogWords } from "./useLogWords"

type Attempt = SimulationDelivery["attempts"][number]

/** The words of the tries of a webhook. */
export interface WebhookTryWords {
    readonly resultOf: (delivery: SimulationDelivery) => WebhookResult
    /** What the app answered at last, as a sentence of its own or as the bare code beside a time. */
    readonly answerOf: (delivery: SimulationDelivery, isShort: boolean) => string
    readonly durationOf: (attempt: Attempt | undefined) => string
    readonly triesOf: (delivery: SimulationDelivery) => ReadonlyArray<WebhookTry>
    readonly failureOf: (delivery: SimulationDelivery) => WebhookFailureView | null
}

const resultOf = (attempt: Attempt | undefined): WebhookResult => {
    if (attempt === undefined) return "open"
    return attempt.failure === null ? "accepted" : "refused"
}

/** How the tries of one vendor's webhooks went and what comes next. */
export const useWebhookTries = (vendor: VendorId): WebhookTryWords => {
    const t = useTranslations("workbench.received")
    const { times } = useLogWords()
    const name = VENDOR_COMPANIES[vendor]

    const labelOf = (attempt: Attempt | undefined, isShort: boolean): string => {
        if (attempt === undefined) return t("sending")
        const status = String(attempt.status ?? "")
        if (attempt.failure !== null && attempt.failure !== "status") return t(`results.${attempt.failure}`)
        return isShort ? status : t("results.status", { status })
    }
    const durationOf = (attempt: Attempt | undefined): string =>
        attempt === undefined ? "" : t("duration", { ms: attempt.durationMs })

    const nextOf = (delivery: SimulationDelivery): string => {
        if (delivery.nextAttemptAt === null)
            return delivery.state === "failed" ? t("failure.spent", { vendor: name }) : ""
        const planned = t("failure.next", { vendor: name, time: times.exact(delivery.nextAttemptAt) })
        const key = delivery.scheduleIsPublished ? "failure.left" : "failure.leftGuess"
        return `${planned} ${t(key, { vendor: name, count: retriesRemaining(delivery) })}`
    }
    return {
        resultOf: (delivery) => resultOf(lastAttemptOf(delivery)),
        answerOf: (delivery, isShort) => labelOf(lastAttemptOf(delivery), isShort),
        durationOf,
        triesOf: (delivery) => {
            const made = delivery.attempts.map((attempt) => ({
                id: String(attempt.number),
                title: t("try", { number: attempt.number, time: times.exact(attempt.at) }),
                result: resultOf(attempt),
                label: labelOf(attempt, true),
                duration: durationOf(attempt),
            }))
            if (delivery.nextAttemptAt === null) return made.length > 1 ? made : []
            const number = delivery.attempts.length + 1
            const planned: WebhookTry = {
                id: "next",
                title: t("try", { number, time: times.exact(delivery.nextAttemptAt) }),
                result: "open",
                label: t("waiting"),
                duration: "",
            }
            return [...made, planned]
        },
        failureOf: (delivery) => {
            const attempt = lastAttemptOf(delivery)
            if (attempt === undefined || attempt.failure === null) return null
            return {
                title: t(`failure.causes.${attempt.failure}`, { status: String(attempt.status ?? "") }),
                description: nextOf(delivery),
            }
        },
    }
}
