"use client"

import { useFormatter, useTranslations } from "next-intl"
import { VENDORS } from "@/modules/config"
import { APP_ROUTES } from "@/modules/routes"
import type { OverviewAttention, SimulationDelivery } from "@/modules/types"
import { lastAttemptOf } from "@/modules/simulation"
import type { OverviewVendorRead } from "./useOverview"
import { useWebhookWords } from "./useWebhookWords"

/** The names behind the ids of a webhook are not read for the overview: a webhook is called by its kind alone. */
const noState = (): undefined => undefined

/** What needs a look: the webhooks a vendor gave up on, those still being sent again, and the vendors left in a test mode. */
export const useOverviewAttention = (): ((vendors: ReadonlyArray<OverviewVendorRead>) => OverviewAttention) => {
    const t = useTranslations("app.overview")
    const modes = useTranslations("app.modes")
    const format = useFormatter()
    const nameOf = useWebhookWords(noState, undefined)

    const timeOf = (at: string): string =>
        format.dateTime(new Date(at), { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    /** The vendor's newest webhook when its last try did not arrive, with why. */
    const failureOf = (vendor: OverviewVendorRead) => {
        const delivery = vendor.latest
        const attempt = delivery === undefined ? undefined : lastAttemptOf(delivery)
        if (delivery === undefined || attempt === undefined) return []
        if (attempt.failure === null || delivery.state === "delivered") return []
        const cause = t(`causes.${attempt.failure}`, { status: String(attempt.status ?? "") })
        return [{ delivery, attempt, cause, vendor }]
    }
    const retryingOf = (delivery: SimulationDelivery, cause: string): string =>
        delivery.nextAttemptAt === null
            ? t("retrying.soon", { cause })
            : t("retrying.at", { cause, time: timeOf(delivery.nextAttemptAt) })

    return (vendors) => {
        const failures = vendors.flatMap((vendor) => failureOf(vendor))
        return {
            broken: failures
                .filter(({ delivery }) => delivery.state === "failed")
                .map(({ delivery, attempt, cause, vendor }) => ({
                    id: delivery.id,
                    title: t("broken.title", { vendor: VENDORS[vendor.id].name }),
                    description: t("broken.description", {
                        count: delivery.attempts.length,
                        time: timeOf(attempt.at),
                        cause,
                    }),
                    logHref: `${APP_ROUTES.logs}?vendor=${vendor.id}&failed=1`,
                })),
            retrying: failures
                .filter(({ delivery }) => delivery.state !== "failed")
                .map(({ delivery, cause, vendor }) => ({
                    id: delivery.id,
                    vendor: vendor.id,
                    title: t("retrying.row", {
                        vendor: VENDORS[vendor.id].name,
                        webhook: nameOf({ delivery, entry: undefined, isEarlier: false }).title,
                    }),
                    description: retryingOf(delivery, cause),
                })),
            modes: vendors.flatMap(({ id, summary }) => {
                const mode = summary.mode.mode
                if (mode === "normal") return []
                const description = t(`modes.${mode}`, { mode: modes(mode) })
                return [{ vendor: id, name: VENDORS[id].name, description }]
            }),
        }
    }
}
