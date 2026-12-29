"use client"

import { useTranslations } from "next-intl"
import { shopPictureUrl, type VendorId } from "@/modules/config"
import { vendorHref } from "@/modules/routes"
import type { AccountCardView, Shop, SimulationVendorView } from "@/modules/types"

/** The card of a vendor that declares an account and simulates an API; null for any other. */
export const useAccountCard = (
    vendor: VendorId,
    shop: Shop | undefined,
    view: SimulationVendorView | undefined,
): AccountCardView | null => {
    const t = useTranslations("workbench.setup")
    const place = shop?.places[vendor]
    if (place === undefined || view === undefined || view.accountForm === null || !view.hasApi) return null
    return {
        name: place.name,
        logo: place.logo === null ? "" : shopPictureUrl(place.logo),
        previewLabel: t("seeInPreview"),
        // the preview where the vendor has one, else its first tab
        previewHref: vendorHref(vendor),
    }
}
