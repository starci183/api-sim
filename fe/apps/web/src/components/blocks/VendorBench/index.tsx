"use client"

import { useTranslations } from "next-intl"
import type { ReactElement, ReactNode } from "react"
import { useIsPhone, useShops, useVendorView } from "@/hooks/sim"
import { mapSlot, useSlotLabels } from "@/hooks/slot"
import { callAddressOf, vendorPublicUrl } from "@/modules/config"
import type { VendorHeader } from "@/modules/types"
import { VendorBenchBase } from "./component"

/** The vendor with the words of its head, and the parts of the tab that is open. */
type VendorBenchProps = {
    readonly header: VendorHeader
    readonly children: ReactNode
}

/** The page of one simulated vendor. */
export const VendorBench = (props: VendorBenchProps): ReactElement => {
    const t = useTranslations("workbench")
    const labelsOf = useSlotLabels()
    const isPhone = useIsPhone()
    const { shop } = useShops()
    const { vendor, title } = props.header
    const { view, slot, reload } = useVendorView(vendor)
    return (
        <VendorBenchBase
            props={{
                head: {
                    header: props.header,
                    address: {
                        label: t("workspace.address"),
                        copyLabel: t("copy.copy"),
                        copiedLabel: t("copy.copied"),
                        copyErrorLabel: t("copy.error"),
                    },
                    origin: callAddressOf(vendor, shop?.id, view?.origin ?? vendorPublicUrl(vendor)),
                    isAddressRead: view !== undefined,
                    isBare: slot.isError === true,
                    isPhone,
                },
                answer: mapSlot(slot, (read) => read.origin),
                labels: { ...labelsOf(""), error: t("workspace.errorTitle", { vendor: title }) },
                errorHint: t("workspace.errorHint"),
            }}
            on={{ retry: reload }}
        >
            {props.children}
        </VendorBenchBase>
    )
}
