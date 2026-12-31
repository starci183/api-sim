"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useIsVendorDown, useVendorHooks } from "@/hooks/sim"
import { mapSlot, useSlotLabels } from "@/hooks/slot"
import type { VendorId } from "@/modules/config"
import { VendorHooksBase } from "./component"

/** The vendor whose registrations are listed. */
type VendorHooksProps = { readonly vendor: VendorId }

/** The webhook addresses the app registered by call at a vendor that has no address field. */
export const VendorHooks = (props: VendorHooksProps): ReactElement | null => {
    const t = useTranslations("workbench.hooks")
    const labelsOf = useSlotLabels()
    const isDown = useIsVendorDown(props.vendor)
    const { slot, reload } = useVendorHooks(props.vendor)
    if (isDown) return null
    return (
        <VendorHooksBase
            props={{
                words: {
                    title: t("title"),
                    none: t("none"),
                    noneHint: t("noneHint"),
                    active: t("active"),
                    stopped: t("stopped"),
                },
                // kept in an object: no address is an answer of its own here, said under the heading
                hooks: mapSlot(slot, (list) => ({ list })),
                labels: labelsOf(""),
            }}
            on={{ retry: reload }}
        />
    )
}
