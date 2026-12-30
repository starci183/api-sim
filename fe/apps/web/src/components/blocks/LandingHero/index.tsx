"use client"

import { useLocale, useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useSession } from "@/hooks/auth"
import { API_VENDOR_IDS, docsHref } from "@/modules/config"
import { APP_ROUTES } from "@/modules/routes"
import { LandingHeroBase } from "./component"

/** The opening of the public page; a reader with a session goes straight to the overview. */
export const LandingHero = (): ReactElement => {
    const t = useTranslations("app.landing")
    const locale = useLocale()
    const { status } = useSession()
    return (
        <LandingHeroBase
            props={{
                title: t("headline"),
                lead: t("lead", { count: API_VENDOR_IDS.length }),
                openLabel: t("open"),
                openHref: status === "signed-in" ? APP_ROUTES.overview : APP_ROUTES.signin,
                docsLabel: t("readDocs"),
                docsHref: docsHref(locale),
            }}
        />
    )
}
