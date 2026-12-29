"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useOverviewView } from "@/hooks/sim"
import { APP_ROUTES } from "@/modules/routes"
import { OverviewSideBase } from "./component"

/** What stands beside the vendors on the first screen: the door to an AI and the table of replaced hosts. */
export const OverviewSide = (): ReactElement => {
    const t = useTranslations("app.overview")
    const code = useTranslations("app.code")
    const { origins } = useOverviewView()
    return (
        <OverviewSideBase
            props={{
                connect: t("connect.label"),
                connectTitle: t("connect.title"),
                connectDescription: t("connect.description"),
                connectHref: APP_ROUTES.connect,
                origins: t("originsTitle"),
                originsCount: origins === undefined ? "" : t("domains", { count: origins.count }),
                originsCode: origins?.code ?? "",
                codeLabels: { copy: code("copy"), copied: code("copied"), copyError: code("copyError") },
            }}
        />
    )
}
