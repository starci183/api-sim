"use client"

import { useLocale, useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { docsHref, REPOSITORY_URL } from "@/modules/config"
import { APP_ROUTES } from "@/modules/routes"
import { PublicHeaderBase } from "./component"

/** Whether the page below fills the window. */
type PublicHeaderProps = { readonly isWide: boolean }

/** The header of the pages that need no account. */
export const PublicHeader = (props: PublicHeaderProps): ReactElement => {
    const t = useTranslations("app.landing")
    return (
        <PublicHeaderBase
            props={{
                label: t("header.label"),
                brand: t("brand"),
                docs: t("header.docs"),
                docsHref: docsHref(useLocale()),
                repository: t("header.github"),
                repositoryHref: REPOSITORY_URL,
                signIn: t("header.signIn"),
                signInHref: APP_ROUTES.signin,
                isWide: props.isWide,
                menu: t("header.openMenu"),
            }}
        />
    )
}
