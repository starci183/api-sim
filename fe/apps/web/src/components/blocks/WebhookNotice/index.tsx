"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useWatch } from "react-hook-form"
import { useVendorSettingsForm } from "@/hooks/rhf"
import { useIsPhone, useVendorSettings, useVendorView } from "@/hooks/sim"
import { VENDORS, type VendorId } from "@/modules/config"
import { WebhookNoticeBase } from "./component"

/** What an address looks like: a server on the reader's own computer. */
const SAMPLE_ADDRESS = "http://127.0.0.1:3000/webhook"

/** The vendor whose webhook address is checked. */
type WebhookNoticeProps = { readonly vendor: VendorId }

/** The missing webhook address of one vendor, and filling it in on the spot. */
export const WebhookNotice = (props: WebhookNoticeProps): ReactElement => {
    const t = useTranslations("workbench.notice")
    const received = useTranslations("workbench.received")
    const isPhone = useIsPhone()
    const { view } = useVendorView(props.vendor)
    const settings = useVendorSettings(props.vendor)
    const form = useVendorSettingsForm({ webhookUrl: "", values: {} })
    const typed = useWatch({ control: form.control, name: "webhookUrl" })
    const submit = form.handleSubmit(async ({ webhookUrl }) => {
        if (webhookUrl === "") form.setError("webhookUrl", { message: t("needed") })
        else await settings.save({ webhookUrl })
    })
    return (
        <WebhookNoticeBase
            props={{
                // Google sends to the address the app gives when it starts watching
                isShown:
                    props.vendor !== "google" &&
                    !VENDORS[props.vendor].registersWebhooksByCall &&
                    view?.settings.webhookUrl === "",
                region: isPhone ? "" : received("title"),
                title: t("title"),
                description: t.has(`description.${props.vendor}`)
                    ? t(`description.${props.vendor}`)
                    : t("description.other", { vendor: VENDORS[props.vendor].company }),
                label: t("label"),
                placeholder: SAMPLE_ADDRESS,
                hint: t("hint"),
                error: form.formState.errors.webhookUrl?.message ?? "",
                save: t("save"),
                address: typed,
                isPending: settings.isPending,
            }}
            on={{
                type: (address) => form.setValue("webhookUrl", address, { shouldDirty: true }),
                submit: () => void submit(),
            }}
        />
    )
}
