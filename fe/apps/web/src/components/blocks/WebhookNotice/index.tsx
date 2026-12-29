"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useVendorView } from "@/hooks/sim"
import { settingsTabOf, vendorTabHref } from "@/modules/routes"
import type { VendorId } from "@/modules/config"
import { WebhookNoticeBase } from "./component"

/** The vendor whose webhook address is checked. */
type WebhookNoticeProps = { readonly vendor: VendorId }

/** The warning of a vendor page whose webhook address is empty. */
export const WebhookNotice = (props: WebhookNoticeProps): ReactElement => {
    const t = useTranslations("app.webhook")
    const { view } = useVendorView(props.vendor)
    return (
        <WebhookNoticeBase
            props={{
                isShown: view?.settings.webhookUrl === "",
                title: t("title"),
                description: t("description"),
                actionLabel: t("action"),
                href: vendorTabHref(props.vendor, settingsTabOf(props.vendor)),
            }}
        />
    )
}
