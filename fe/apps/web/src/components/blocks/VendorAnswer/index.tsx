"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useVendorView } from "@/hooks/sim"
import { mapSlot, useSlotLabels } from "@/hooks/slot"
import { VENDORS, type VendorId } from "@/modules/config"
import { VendorAnswerBase } from "./component"

/** The vendor that is asked. */
type VendorAnswerProps = { readonly vendor: VendorId }

/** Says it in the place of the phone when the simulator does not answer for a vendor; the phone and the rest stand aside then. */
export const VendorAnswer = (props: VendorAnswerProps): ReactElement => {
    const t = useTranslations("workbench.workspace")
    const labelsOf = useSlotLabels()
    const { slot, reload } = useVendorView(props.vendor)
    return (
        <VendorAnswerBase
            props={{
                answer: mapSlot(slot, (read) => read.origin),
                labels: { ...labelsOf(""), error: t("errorTitle", { vendor: VENDORS[props.vendor].name }) },
                errorHint: t("errorHint"),
            }}
            on={{ retry: reload }}
        />
    )
}
