"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useSideBarStore } from "@/hooks/zustand/side-bar"
import { VENDOR_GROUPS, VENDORS } from "@/modules/config"
import { APP_ROUTES, navigation, placeOf, vendorHref } from "@/modules/routes"
import { SiteNavigationBase } from "./component"

/** The side bar of every page of the tool, on a wide screen. */
export const SiteNavigation = (): ReactElement => {
    const t = useTranslations("app.shell")
    const isFolded = useSideBarStore((choice) => choice.isFolded)
    const setFolded = useSideBarStore((choice) => choice.setFolded)
    return (
        <SiteNavigationBase
            props={{
                label: t("places"),
                overview: t("overview"),
                overviewHref: APP_ROUTES.overview,
                logs: t("logs"),
                logsHref: APP_ROUTES.logs,
                groups: VENDOR_GROUPS.map((group) => ({
                    id: group.id,
                    label: t(`groups.${group.id}`),
                    vendors: group.vendors.map((id) => ({ id, label: VENDORS[id].name, href: vendorHref(id) })),
                })),
                connect: t("connect"),
                connectHref: APP_ROUTES.connect,
                current: placeOf(navigation.usePathname()) ?? "",
                isFolded,
                fold: t("collapse"),
                unfold: t("expand"),
            }}
            on={{ setFolded }}
        />
    )
}
