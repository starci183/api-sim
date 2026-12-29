import type { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"
import type { ReactElement } from "react"
import { docsHref } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { APP_ROUTES } from "@/modules/routes"
import { LandingPageBase } from "./component"

/** The document title and description of the landing page, in the requested language. */
export const landingMetadata = async (): Promise<Metadata> => {
    const t = await getTranslations("app.landing")
    return { ...simMetadata(t("title")), description: t("description") }
}

/** The public page at "/": open to everyone, reads no data. */
export const LandingPage = async (): Promise<ReactElement> => {
    const t = await getTranslations("app.landing")
    return (
        <LandingPageBase
            props={{
                title: t("title"),
                lead: t("lead"),
                openLabel: t("open"),
                openHref: APP_ROUTES.signin,
                docsLabel: t("readDocs"),
                docsHref: docsHref(await getLocale()),
            }}
        />
    )
}
