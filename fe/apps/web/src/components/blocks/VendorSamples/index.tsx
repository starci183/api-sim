"use client"

import { useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import { isVendorId, SAMPLE_TAB_NAMES, vendorPublicUrl, WEBHOOK_SAMPLES, type VendorId } from "@/modules/config"
import { VendorSamplesBase } from "./component"

/** The samples in the order the public page shows them, which is its own. */
const SAMPLE_IDS: ReadonlyArray<VendorId> = Object.keys(SAMPLE_TAB_NAMES).filter((id) => isVendorId(id))

/** The public page's look at what each vendor sends; every sample is written in the page, no server is called. */
export const VendorSamples = (): ReactElement => {
    const t = useTranslations("app.landing.samples")
    const [vendor, setVendor] = useState<VendorId>("sepay")
    const lines = WEBHOOK_SAMPLES[vendor] ?? []
    const code = (vendor === "google" ? [...lines, t("noBody")] : lines).join("\n")
    return (
        <VendorSamplesBase
            props={{
                label: t("label"),
                tabsLabel: t("tabs"),
                previousLabel: t("previous"),
                nextLabel: t("next"),
                tabs: SAMPLE_IDS.map((id) => ({ id, label: SAMPLE_TAB_NAMES[id] ?? id })),
                selected: vendor,
                canTerm: t("can"),
                can: t(`capabilities.${vendor}`),
                addressTerm: t("address"),
                address: vendorPublicUrl(vendor),
                copyLabel: t("copy"),
                copiedLabel: t("copied"),
                copyErrorLabel: t("copyError"),
                received: t("received"),
                code,
            }}
            on={{
                select: (id) => {
                    if (isVendorId(id)) setVendor(id)
                },
            }}
        />
    )
}
