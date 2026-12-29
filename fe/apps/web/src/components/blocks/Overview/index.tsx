"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useVendors } from "@/hooks/sim"
import { mapSlot, useSlotLabels } from "@/hooks/slot"
import { VENDOR_IDS } from "@/modules/config"
import { APP_ROUTES } from "@/modules/routes"
import { OverviewBase } from "./component"

/** The first screen: how to connect an app, and what each vendor is doing now. */
export const Overview = (): ReactElement => {
    const t = useTranslations("app.overview")
    const modes = useTranslations("app.modes")
    const code = useTranslations("app.code")
    const labelsOf = useSlotLabels()
    const { slot, origins, reload } = useVendors()
    const codeLabels = { copy: code("copy"), copied: code("copied"), copyError: code("copyError") }
    const steps = [t("steps.address"), t("steps.webhook"), t("steps.try")]
    return (
        <OverviewBase
            props={{
                words: {
                    stepsTitle: t("stepsTitle"),
                    vendorsTitle: t("vendorsTitle"),
                    originsTitle: t("originsTitle"),
                    originsHint: t("originsHint"),
                    address: t("address"),
                    ...codeLabels,
                },
                steps: steps.map((description, index) => ({
                    id: String(index),
                    term: String(index + 1),
                    description,
                })),
                vendors: mapSlot(slot, (vendors) =>
                    vendors.map((vendor) => {
                        const id = VENDOR_IDS.find((each) => each === vendor.id)
                        const webhook = vendor.webhookUrl === "" ? t("webhookMissing") : vendor.webhookUrl
                        return {
                            id: vendor.id,
                            title: vendor.title,
                            origin: vendor.origin,
                            summary: `${t("mode")}: ${modes(vendor.mode.mode)} · ${t("webhook")}: ${webhook}`,
                            href: id ? APP_ROUTES[id] : APP_ROUTES.overview,
                            openLabel: t("open", { name: vendor.title }),
                        }
                    }),
                ),
                labels: labelsOf(t("empty")),
                origins,
                codeLabels,
            }}
            on={{ retry: reload }}
        />
    )
}
