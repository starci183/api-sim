"use client"

import { useTranslations } from "next-intl"
import { SETUP_SECTIONS, shopPictureUrl, type VendorId } from "@/modules/config"
import { vendorHref } from "@/modules/routes"
import type { AccountCardView, Shop, SimulationVendorView } from "@/modules/types"

/** The card of a vendor whose tab is drawn from its form and that simulates an API; null for any other. */
export const useAccountCard = (
    vendor: VendorId,
    shop: Shop | undefined,
    view: SimulationVendorView | undefined,
): AccountCardView | null => {
    const t = useTranslations("workbench.setup")
    const place = SETUP_SECTIONS[vendor].length === 0 ? shop?.places[vendor] : undefined
    if (place === undefined || view === undefined || view.accountForm === null || !view.hasApi) return null
    return {
        name: place.name,
        logo: place.logo === null ? "" : shopPictureUrl(place.logo),
        previewLabel: t("seeInPreview"),
        // the preview where the vendor has one, else its first tab
        previewHref: vendorHref(vendor),
    }
}
