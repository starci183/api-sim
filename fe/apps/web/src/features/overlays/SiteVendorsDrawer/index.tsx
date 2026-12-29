"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useVendorStates } from "@/hooks/sim"
import { useSiteSheetStore } from "@/hooks/zustand/site-sheet"
import { VENDOR_IDS, VENDOR_NAMES } from "@/modules/config"
import { APP_ROUTES } from "@/modules/routes"
import { SiteVendorsDrawerBase } from "./component"

/** The sheet behind "Vendors" of the phone's bar. */
export const SiteVendorsDrawer = (): ReactElement => {
    const t = useTranslations("app.shell")
    const modes = useTranslations("app.modes")
    const isOpen = useSiteSheetStore((state) => state.sheet === "vendors")
    const close = useSiteSheetStore((state) => state.close)
    const states = useVendorStates(isOpen)
    return (
        <SiteVendorsDrawerBase
            props={{
                isOpen,
                title: t("vendors"),
                closeLabel: t("closeSheet"),
                vendors: VENDOR_IDS.map((id) => {
                    const state = states.find((each) => each.id === id)
                    const webhook = state?.webhookUrl === "" ? t("webhookMissing") : t("webhookSet")
                    return {
                        id,
                        name: VENDOR_NAMES[id],
                        href: APP_ROUTES[id],
                        webhook: state === undefined ? "" : webhook,
                        mode: state === undefined || state.mode.mode === "normal" ? "" : modes(state.mode.mode),
                    }
                }),
            }}
            on={{ close }}
        />
    )
}
