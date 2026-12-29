"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useVendorStates } from "@/hooks/sim"
import { useSiteSheetStore } from "@/hooks/zustand/site-sheet"
import { VENDOR_GROUPS, VENDORS, type VendorId } from "@/modules/config"
import { APP_ROUTES } from "@/modules/routes"
import { SiteVendorsDrawerBase } from "./component"

/** The sheet behind "Vendors" of the phone's bar. */
export const SiteVendorsDrawer = (): ReactElement => {
    const t = useTranslations("app.shell")
    const modes = useTranslations("app.modes")
    const isOpen = useSiteSheetStore((state) => state.sheet === "vendors")
    const close = useSiteSheetStore((state) => state.close)
    const states = useVendorStates(isOpen)
    const lineOf = (id: VendorId) => {
        const state = states.find((each) => each.id === id)
        const webhook = state?.webhookUrl === "" ? t("webhookMissing") : t("webhookSet")
        return {
            id,
            name: VENDORS[id].name,
            href: APP_ROUTES[id],
            // KiotViet has no address in its settings: the app registers them
            webhook: state === undefined || id === "kiotviet" ? "" : webhook,
            mode: state === undefined || state.mode.mode === "normal" ? "" : modes(state.mode.mode),
        }
    }
    return (
        <SiteVendorsDrawerBase
            props={{
                isOpen,
                title: t("vendors"),
                closeLabel: t("closeSheet"),
                groups: VENDOR_GROUPS.map((group) => ({
                    id: group.id,
                    label: t(`groups.${group.id}`),
                    vendors: group.vendors.map((id) => lineOf(id)),
                })),
            }}
            on={{ close }}
        />
    )
}
