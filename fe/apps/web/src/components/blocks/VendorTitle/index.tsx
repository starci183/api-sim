"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useIsPhone, useVendorView, useWebhookState } from "@/hooks/sim"
import { mapSlot, useSlotLabels } from "@/hooks/slot"
import type { VendorHeader } from "@/modules/types"
import { VendorTitleBase } from "./component"

/** The vendor with the words of its head. */
type VendorTitleProps = { readonly header: VendorHeader }

/** The one heading of a simulated vendor's settings. */
export const VendorTitle = (props: VendorTitleProps): ReactElement => {
    const t = useTranslations("workbench")
    const labelsOf = useSlotLabels()
    const isPhone = useIsPhone()
    const { vendor, title } = props.header
    const { slot, reload } = useVendorView(vendor)
    const webhook = useWebhookState(vendor)
    return (
        <VendorTitleBase
            props={{
                header: props.header,
                state: webhook === null ? "" : t(`workspace.webhook.${webhook}`),
                answer: mapSlot(slot, (read) => read.origin),
                isBare: slot.isError === true,
                labels: { ...labelsOf(""), error: t("workspace.errorTitle", { vendor: title }) },
                errorHint: t("workspace.errorHint"),
                isPhone,
            }}
            on={{ retry: reload }}
        />
    )
}
