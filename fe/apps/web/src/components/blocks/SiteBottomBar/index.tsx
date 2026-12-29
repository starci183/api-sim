"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useSiteSheetStore } from "@/hooks/zustand/site-sheet"
import { VENDOR_IDS } from "@/modules/config"
import { APP_ROUTES, navigation, placeOf } from "@/modules/routes"
import { SiteBottomBarBase, type SiteBottomBarView } from "./component"

const VENDOR_PLACES: ReadonlySet<string> = new Set(VENDOR_IDS)

/** The place of the bar a path belongs to: a vendor's page to the vendors, any other page of the tool to the rest, an unknown address to none. */
const barPlaceOf = (pathname: string): SiteBottomBarView["current"] => {
    const place = placeOf(pathname)
    if (place === "overview" || place === "logs") return place
    if (place === undefined) return ""
    return VENDOR_PLACES.has(place) ? "vendors" : "more"
}

/** The bar at the foot of every page of the tool, on a phone. */
export const SiteBottomBar = (): ReactElement => {
    const t = useTranslations("app.shell")
    const open = useSiteSheetStore((state) => state.open)
    return (
        <SiteBottomBarBase
            props={{
                overview: t("overview"),
                overviewHref: APP_ROUTES.overview,
                vendors: t("vendors"),
                logs: t("logs"),
                logsHref: APP_ROUTES.logs,
                more: t("more"),
                current: barPlaceOf(navigation.usePathname()),
            }}
            on={{ openVendors: () => open("vendors"), openMore: () => open("more") }}
        />
    )
}
