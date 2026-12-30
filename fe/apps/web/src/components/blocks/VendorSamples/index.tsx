"use client"

import { useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import {
    GREETING_SLOT,
    SAMPLE_TAB_NAMES,
    vendorPublicUrl,
    WEBHOOK_SAMPLES,
    type SampledVendorId,
} from "@/modules/config"
import { VendorSamplesBase } from "./component"

const isSampled = (id: string): id is SampledVendorId => Object.hasOwn(SAMPLE_TAB_NAMES, id)

/** The samples in the order the public page shows them, which is its own. */
const SAMPLE_IDS: ReadonlyArray<SampledVendorId> = Object.keys(SAMPLE_TAB_NAMES).filter((id) => isSampled(id))

/** The public page's look at what each vendor sends; every sample is written in the page, no server is called. */
export const VendorSamples = (): ReactElement => {
    const t = useTranslations("app.landing.samples")
    const [vendor, setVendor] = useState<SampledVendorId>("sepay")
    const lines = WEBHOOK_SAMPLES[vendor].map((line) => line.replace(GREETING_SLOT, t("greeting")))
    const code = (vendor === "google" ? [...lines, t("noBody")] : lines).join("\n")
    return (
        <VendorSamplesBase
            props={{
                label: t("label", { count: SAMPLE_IDS.length }),
                tabsLabel: t("tabs"),
                moreLabel: t("more"),
                remainingLabels: Array.from({ length: SAMPLE_IDS.length + 1 }, (_, count) => t("remaining", { count })),
                previousLabel: t("previous"),
                nextLabel: t("next"),
                tabs: SAMPLE_IDS.map((id) => ({ id, label: SAMPLE_TAB_NAMES[id] })),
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
                    if (isSampled(id)) setVendor(id)
                },
            }}
        />
    )
}
