"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useOverviewView } from "@/hooks/sim"
import { APP_ROUTES } from "@/modules/routes"
import { OverviewSideBase } from "./component"

/** What stands beside the vendors on the first screen: what runs by itself, the test modes, the door to an AI and the table of replaced hosts. */
export const OverviewSide = (): ReactElement => {
    const t = useTranslations("app.overview")
    const code = useTranslations("app.code")
    const read = useOverviewView()
    const { origins } = read
    return (
        <OverviewSideBase
            props={{
                retrying: read.attention.retrying,
                retryingTitle: t("retrying.title"),
                send: t("retrying.send"),
                modes: read.attention.modes,
                modesTitle: t("modes.title"),
                turnOff: t("modes.turnOff"),
                connectTitle: t("connect.title"),
                connectAction: t("connect.action"),
                connectDescription: t("connect.description"),
                connectHref: APP_ROUTES.connect,
                origins: t("originsTitle"),
                originsCount: origins === undefined ? "" : t("domains", { count: origins.count }),
                originsCode: origins?.code ?? "",
                codeLabels: { copy: code("copy"), copied: code("copied"), copyError: code("copyError") },
                isReplaying: read.isReplaying,
                isRestoring: read.isRestoring,
            }}
            on={{ replay: read.replay, restore: read.restore }}
        />
    )
}
