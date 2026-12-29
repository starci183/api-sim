"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { usePhoneZoom } from "@/hooks/phone"
import { useIsVendorDown } from "@/hooks/sim"
import type { VendorId } from "@/modules/config"
import { PhoneZoomBase } from "./component"

/** The vendor whose phone it opens. */
type PhoneZoomProps = { readonly vendor: VendorId }

/** Opens the phone of a preview over the whole window; it is the phone that is there, not another one. */
export const PhoneZoom = (props: PhoneZoomProps): ReactElement => {
    const t = useTranslations("workbench.stage")
    const { isZoomed, toggle } = usePhoneZoom(useIsVendorDown(props.vendor))
    return <PhoneZoomBase props={{ label: isZoomed ? t("reduce") : t("enlarge"), isZoomed }} on={{ toggle }} />
}
