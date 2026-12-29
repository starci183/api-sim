"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useSession } from "@/hooks/auth"
import { APP_ROUTES } from "@/modules/routes"
import { MissingNoticeBase } from "./component"

/** The missing page: a reader with a session goes back to the overview, a guest to the public page, which needs no account. */
export const MissingNotice = (): ReactElement => {
    const t = useTranslations("app.notFound")
    const { status } = useSession()
    const isMember = status === "signed-in"
    return (
        <MissingNoticeBase
            props={{
                message: t("message"),
                homeLabel: isMember ? t("home") : t("landing"),
                homeHref: isMember ? APP_ROUTES.overview : APP_ROUTES.home,
            }}
        />
    )
}
