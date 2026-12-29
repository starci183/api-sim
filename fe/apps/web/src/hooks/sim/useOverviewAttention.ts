"use client"

import { useFormatter, useTranslations } from "next-intl"
import { VENDOR_NAMES } from "@/modules/config"
import type { OverviewAttention, SimulationDelivery } from "@/modules/types"
import { lastAttemptOf, retriesRemaining } from "@/modules/simulation"
import type { OverviewVendorRead } from "./useOverview"

/** What needs a look: the webhooks that did not arrive first, then the vendors left in a test mode. */
export const useOverviewAttention = (): ((
    vendors: ReadonlyArray<OverviewVendorRead>,
) => ReadonlyArray<OverviewAttention>) => {
    const t = useTranslations("app.overview.attention")
    const modes = useTranslations("app.modes")
    const format = useFormatter()

    const restOf = (delivery: SimulationDelivery): string => {
        if (delivery.state === "failed") return t("rest.spent")
        const count = retriesRemaining(delivery)
        return count > 0 ? t("rest.left", { count }) : t("rest.none")
    }
    const webhookOf = (vendor: OverviewVendorRead): ReadonlyArray<OverviewAttention> => {
        const delivery = vendor.latest
        const attempt = delivery === undefined ? undefined : lastAttemptOf(delivery)
        if (delivery === undefined || attempt === undefined) return []
        if (attempt.failure === null || delivery.state === "delivered") return []
        const sentence = t("webhook", {
            vendor: VENDOR_NAMES[vendor.id],
            cause: t(`causes.${attempt.failure}`, { status: String(attempt.status ?? "") }),
            time: format.dateTime(new Date(attempt.at), { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
            rest: restOf(delivery),
        })
        return [{ id: delivery.id, sentence, actionLabel: t("resend"), command: { replay: delivery.id } }]
    }
    const modeOf = (vendor: OverviewVendorRead): ReadonlyArray<OverviewAttention> => {
        const mode = vendor.summary.mode.mode
        if (mode === "normal") return []
        const sentence = t(`modes.${mode}`, { vendor: VENDOR_NAMES[vendor.id], mode: modes(mode) })
        const actionLabel = t(mode === "error" ? "turnOffError" : "turnOff")
        return [{ id: `mode-${vendor.id}`, sentence, actionLabel, command: { restore: vendor.id } }]
    }
    return (vendors) => [
        ...vendors.flatMap((vendor) => webhookOf(vendor)),
        ...vendors.flatMap((vendor) => modeOf(vendor)),
    ]
}
