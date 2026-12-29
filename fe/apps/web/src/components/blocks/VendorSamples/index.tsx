"use client"

import { useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import { SAMPLE_TAB_NAMES, VENDOR_IDS, vendorPublicUrl, WEBHOOK_SAMPLES, type VendorId } from "@/modules/config"
import { VendorSamplesBase } from "./component"

const KNOWN_IDS: ReadonlySet<string> = new Set(VENDOR_IDS)

const isVendorId = (value: string): value is VendorId => KNOWN_IDS.has(value)

/** The public page's look at what each vendor sends; every sample is written in the page, no server is called. */
export const VendorSamples = (): ReactElement => {
    const t = useTranslations("app.landing.samples")
    const [vendor, setVendor] = useState<VendorId>("sepay")
    const lines = WEBHOOK_SAMPLES[vendor]
    const code = (vendor === "google" ? [...lines, t("noBody")] : lines).join("\n")
    return (
        <VendorSamplesBase
            props={{
                label: t("label"),
                tabsLabel: t("tabs"),
                previousLabel: t("previous"),
                nextLabel: t("next"),
                tabs: VENDOR_IDS.map((id) => ({ id, label: SAMPLE_TAB_NAMES[id] })),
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
