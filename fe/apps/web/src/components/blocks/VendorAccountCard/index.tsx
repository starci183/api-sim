"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useShops, useVendorView } from "@/hooks/sim"
import { shopPictureUrl, type VendorId } from "@/modules/config"
import { vendorPreviewHref } from "@/modules/routes"
import { VendorAccountCardBase } from "./component"

/** The vendor that is set up. */
type VendorAccountCardProps = { readonly vendor: VendorId }

/** Beside the settings of a vendor that declares an account and simulates an API; nothing for any other. */
export const VendorAccountCard = (props: VendorAccountCardProps): ReactElement | null => {
    const t = useTranslations("workbench.setup")
    const { shop } = useShops()
    const { view } = useVendorView(props.vendor)
    const place = shop?.places[props.vendor]
    if (place === undefined || view?.accountForm == null || !view.hasApi) return null
    return (
        <VendorAccountCardBase
            props={{
                name: place.name,
                logo: place.logo === null ? undefined : shopPictureUrl(place.logo),
                previewLabel: t("seeInPreview"),
                previewHref: vendorPreviewHref(props.vendor),
            }}
        />
    )
}
