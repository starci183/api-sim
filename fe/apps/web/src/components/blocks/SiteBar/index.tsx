"use client"

import { useLocale, useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useAccount } from "@/hooks/sim"
import { useSiteSheetStore } from "@/hooks/zustand/site-sheet"
import { docsHref } from "@/modules/config"
import { APP_ROUTES } from "@/modules/routes"
import { SiteBarBase } from "./component"

/** The bar of every page of the tool. */
export const SiteBar = (): ReactElement => {
    const t = useTranslations("app.shell")
    const { isSignedIn, profile, tone } = useAccount()
    const open = useSiteSheetStore((state) => state.open)
    return (
        <SiteBarBase
            props={{
                brand: t("brand"),
                homeHref: APP_ROUTES.overview,
                docs: t("docs"),
                docsHref: docsHref(useLocale()),
                person: isSignedIn ? (profile?.name ?? t("noPerson")) : "",
                tone,
            }}
            on={{ openAccount: () => open("more") }}
        />
    )
}
