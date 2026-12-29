"use client"

import { useFormatter, useTranslations } from "next-intl"
import { VENDOR_IDS, VENDORS, type VendorId } from "@/modules/config"
import { settingsTabOf, vendorHref, vendorTabHref } from "@/modules/routes"
import type { OverviewStep } from "@/modules/types"
import type { OverviewProgress } from "./useOverview"

/** The vendor the steps lead to while none is in use: a bank transfer needs no permission and one webhook address. */
const FIRST_VENDOR: VendorId = "sepay"

/**
 * The three steps of connecting an app, or none once all are done. `hasMainCommand` says that another button of the
 * screen leads, so no step's does.
 */
export const useOverviewSteps = (): ((
    progress: OverviewProgress | undefined,
    hasMainCommand: boolean,
) => ReadonlyArray<OverviewStep>) => {
    const t = useTranslations("app.overview.steps")
    const format = useFormatter()

    return (progress, hasMainCommand) => {
        if (progress === undefined) return []
        const { latestCall, webhookVendor, isTried } = progress
        if (latestCall !== undefined && webhookVendor !== undefined && isTried) return []
        const called: VendorId | undefined = VENDOR_IDS.find((id) => id === latestCall?.vendor)
        const vendor = called ?? FIRST_VENDOR
        const time =
            latestCall === undefined
                ? ""
                : format.dateTime(new Date(latestCall.at), { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
        const name = VENDORS[vendor].name
        const webhookAction = {
            label: t("webhook.action"),
            href: vendorTabHref(vendor, settingsTabOf(vendor)),
            isMain: !hasMainCommand,
        }
        const tryAction = {
            label: t("try.action", { vendor: name }),
            href: vendorHref(vendor),
            isMain: !hasMainCommand && webhookVendor !== undefined,
        }
        return [
            {
                id: "address",
                number: 1,
                title: t("address.title"),
                description:
                    called === undefined
                        ? t("address.open")
                        : t("address.done", { vendor: VENDORS[called].name, time }),
                isDone: latestCall !== undefined,
                action: null,
            },
            {
                id: "webhook",
                number: 2,
                title: t("webhook.title"),
                description:
                    webhookVendor === undefined
                        ? t("webhook.open")
                        : t("webhook.done", { vendor: VENDORS[webhookVendor].name }),
                isDone: webhookVendor !== undefined,
                action: webhookVendor === undefined ? webhookAction : null,
            },
            {
                id: "try",
                number: 3,
                title: t("try.title"),
                description: isTried ? t("try.done") : t("try.open"),
                isDone: isTried,
                action: isTried ? null : tryAction,
            },
        ]
    }
}
