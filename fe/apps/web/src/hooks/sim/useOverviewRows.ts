"use client"

import { useFormatter, useTranslations } from "next-intl"
import { VENDORS } from "@/modules/config"
import { vendorHref } from "@/modules/routes"
import type { OverviewRow, SimulationDelivery } from "@/modules/types"
import { lastAttemptOf } from "@/modules/simulation"
import type { OverviewVendorRead } from "./useOverview"

/** The scheme of an address, which a row leaves out. */
const SCHEME = /^https?:\/\//

/** The vendors as rows of their lists, in the reader's words. */
export const useOverviewRows = (): ((vendors: ReadonlyArray<OverviewVendorRead>) => ReadonlyArray<OverviewRow>) => {
    const t = useTranslations("app.overview")
    const format = useFormatter()

    /** What became of the newest webhook. */
    const sentOf = (delivery: SimulationDelivery | undefined, unsent: string) => {
        const attempt = delivery === undefined ? undefined : lastAttemptOf(delivery)
        if (attempt === undefined) return { status: unsent, isFailed: false }
        const time = format.dateTime(new Date(attempt.at), { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
        return attempt.failure === null
            ? { status: t("received", { time }), isFailed: false }
            : { status: t("missed", { time }), isFailed: true }
    }
    return (vendors) =>
        vendors.map(({ id, summary, latest }) => {
            const isRegistered = VENDORS[id].registersWebhooksByCall === true
            const unsent = isRegistered ? t("webhookRegistered") : t("neverSent")
            const isMissing = !isRegistered && summary.webhookUrl === ""
            const sent = isMissing ? { status: t("webhookMissing"), isFailed: false } : sentOf(latest, unsent)
            return {
                id,
                name: VENDORS[id].name,
                path: vendorHref(id),
                origin: summary.origin,
                address: summary.origin.replace(SCHEME, ""),
                copyLabel: t("copyAddress", { vendor: VENDORS[id].name }),
                ...sent,
            }
        })
}
