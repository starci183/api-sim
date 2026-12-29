"use client"

import { useFormatter, useTranslations } from "next-intl"
import type { VendorId } from "@/modules/config"
import { headerText, lastAttemptOf } from "@/modules/simulation"
import type { SimulationDelivery, SimulationLogEntry, WebhookRow, WebhookView } from "@/modules/types"
import { laidOutBody } from "@/modules/webhook-text"
import { useLogWords } from "./useLogWords"
import { useProfiles } from "./useProfiles"
import { useWebhookTries } from "./useWebhookTries"
import { useWebhookWords } from "./useWebhookWords"

/** A webhook as the page shows it. */
export interface WebhookViews {
    /** The newest one, with everything that travelled. */
    readonly latestOf: (delivery: SimulationDelivery) => WebhookView
    /** An earlier one, on one row. */
    readonly rowOf: (delivery: SimulationDelivery) => WebhookRow
}

/** The webhooks of one vendor in the reader's words, each beside the line of the log that has its texts. */
export const useWebhookViews = (
    vendor: VendorId,
    state: unknown,
    entries: ReadonlyArray<SimulationLogEntry> | undefined,
): WebhookViews => {
    const t = useTranslations("workbench.received")
    const format = useFormatter()
    const people = useProfiles()
    const { times } = useLogWords()
    const nameOf = useWebhookWords(vendor, state, people.profiles)
    const tries = useWebhookTries(vendor)
    const lines = new Map(
        entries?.flatMap((entry) => (entry.deliveryId === null ? [] : [[entry.deliveryId, entry] as const])),
    )

    const timeOf = (delivery: SimulationDelivery): string => {
        const attempt = lastAttemptOf(delivery)
        return attempt === undefined ? "" : times.exact(attempt.at)
    }
    const bodyNoteOf = (entry: SimulationLogEntry | undefined): string => {
        if (entry === undefined) return ""
        if (entry.requestBody === "") return t(vendor === "google" ? "body.google" : "body.empty")
        return vendor === "meta" && entry.requestBody.includes(String.raw`\u`) ? t("body.meta") : ""
    }
    const answerNoteOf = (delivery: SimulationDelivery): string => {
        const attempt = lastAttemptOf(delivery)
        const isBlank = attempt !== undefined && attempt.status !== null && attempt.responseBody === ""
        return isBlank ? t("noAnswerBody") : ""
    }
    const latestOf = (delivery: SimulationDelivery): WebhookView => {
        const entry = lines.get(delivery.id)
        const attempt = lastAttemptOf(delivery)
        const [first] = delivery.attempts
        const failure = tries.failureOf(delivery)
        const { title, subject } = nameOf({ delivery, entry, isEarlier: false })
        const sent = delivery.attempts.length
        return {
            id: delivery.id,
            title,
            caption: first === undefined ? subject : t("sentAt", { subject, time: times.exact(first.at) }),
            result: tries.resultOf(delivery),
            label: tries.answerOf(delivery, false),
            measure: sent > 1 && failure === null ? t("times", { count: sent }) : tries.durationOf(attempt),
            failure,
            tries: tries.triesOf(delivery),
            headers: headerText(entry?.requestHeaders ?? {}),
            body: laidOutBody(entry?.requestBody ?? ""),
            bodyNote: bodyNoteOf(entry),
            answer: attempt?.responseBody ?? "",
            answerNote: answerNoteOf(delivery),
            lost: entry === undefined && attempt !== undefined ? t("lost") : "",
            signedText: entry?.signedText ?? "",
        }
    }
    const rowOf = (delivery: SimulationDelivery): WebhookRow => {
        const { title, about } = nameOf({ delivery, entry: lines.get(delivery.id), isEarlier: true })
        const attempt = lastAttemptOf(delivery)
        const parts = [tries.answerOf(delivery, true), tries.durationOf(attempt)].filter((each) => each !== "")
        return {
            id: delivery.id,
            title,
            caption: [about, timeOf(delivery)].filter((each) => each !== "").join(", "),
            result: tries.resultOf(delivery),
            label: format.list(parts, { type: "unit", style: "short" }),
        }
    }
    return { latestOf, rowOf }
}
