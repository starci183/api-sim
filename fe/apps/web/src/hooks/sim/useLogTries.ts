"use client"

import { useTranslations } from "next-intl"
import type { LogTryView, SimulationDelivery } from "@/modules/types"
import { retriesRemaining } from "@/modules/simulation"
import { useLogWords } from "./useLogWords"

type Attempt = SimulationDelivery["attempts"][number]

/** Every try of a webhook in the order they went, and the one still to come after them. */
export const useLogTries = (): ((
    delivery: SimulationDelivery | undefined,
    vendor: string,
) => ReadonlyArray<LogTryView>) => {
    const t = useTranslations("app.log")
    const words = useLogWords()

    const endOf = ({ failure, status }: Attempt): string =>
        failure === null || failure === "status"
            ? t("result.status", { status: String(status ?? "") })
            : t(`result.${failure}`)
    const tryOf = (attempt: Attempt, isSaid: boolean): LogTryView => ({
        id: String(attempt.number),
        title: t("detail.try", { number: attempt.number }),
        time: words.times.exact(attempt.at),
        about: isSaid
            ? t("detail.took", { ms: attempt.durationMs })
            : t("detail.ended", { end: endOf(attempt), ms: attempt.durationMs }),
        status: attempt.failure === null ? "done" : "error",
    })
    return (delivery, vendor) => {
        if (delivery === undefined) return []
        const planned: ReadonlyArray<LogTryView> =
            delivery.nextAttemptAt === null
                ? []
                : [
                      {
                          id: "next",
                          title: t("detail.nextTry"),
                          time: words.times.exact(delivery.nextAttemptAt),
                          about: t(delivery.scheduleIsPublished ? "detail.left" : "detail.leftGuess", {
                              left: retriesRemaining(delivery),
                              vendor,
                          }),
                          status: "waiting",
                      },
                  ]
        // the alert above names the one reason they all failed for: a try then says only when it went and how long it took
        const isSaid =
            delivery.attempts.every(({ failure }) => failure !== null) &&
            new Set(delivery.attempts.map((attempt) => endOf(attempt))).size === 1
        return [...delivery.attempts.map((attempt) => tryOf(attempt, isSaid)), ...planned]
    }
}
