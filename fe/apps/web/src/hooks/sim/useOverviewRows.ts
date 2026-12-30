"use client"

import { useFormatter, useTranslations } from "next-intl"
import { VENDORS } from "@/modules/config"
import { vendorHref } from "@/modules/routes"
import type { OverviewLatest, OverviewRow, SimulationDelivery } from "@/modules/types"
import { lastAttemptOf, retriesRemaining } from "@/modules/simulation"
import type { OverviewVendorRead } from "./useOverview"

/** The vendors as rows of the table, in the reader's words. */
export const useOverviewRows = (): ((vendors: ReadonlyArray<OverviewVendorRead>) => ReadonlyArray<OverviewRow>) => {
    const t = useTranslations("app.overview")
    const modes = useTranslations("app.modes")
    const format = useFormatter()

    const noteOf = (delivery: SimulationDelivery): string => {
        if (delivery.state === "delivered") return ""
        if (delivery.state === "failed") return t("spent")
        const count = retriesRemaining(delivery)
        return count > 0 ? t("retriesLeft", { count }) : ""
    }
    const latestOf = (delivery: SimulationDelivery | undefined): OverviewLatest | null => {
        const attempt = delivery === undefined ? undefined : lastAttemptOf(delivery)
        if (delivery === undefined || attempt === undefined) return null
        const time = format.dateTime(new Date(attempt.at), { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
        if (attempt.failure === null) {
            return { failure: "", text: t("sentAt", { status: String(attempt.status ?? ""), time }), note: "" }
        }
        const failure = attempt.status === null ? t(`noAnswer.${attempt.failure}`) : String(attempt.status)
        return { failure, text: t("failedAt", { time }), note: noteOf(delivery) }
    }
    return (vendors) =>
        vendors.map(({ id, summary, latest }) => ({
            id,
            name: VENDORS[id].name,
            path: vendorHref(id),
            origin: summary.origin,
            copyLabel: t("copyAddress", { vendor: VENDORS[id].name }),
            webhook: VENDORS[id].registersWebhooksByCall ? t("webhookRegistered") : summary.webhookUrl,
            latest: latestOf(latest),
            mode: modes(summary.mode.mode),
            isFaulty: summary.mode.mode !== "normal",
        }))
}
