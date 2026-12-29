"use client"

import { useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import { useIsPhone, useOverviewView } from "@/hooks/sim"
import { useCopy } from "@/hooks/reuseables"
import { useSlotLabels } from "@/hooks/slot"
import { VENDOR_IDS } from "@/modules/config"
import { APP_ROUTES, navigation } from "@/modules/routes"
import { OverviewBase } from "./component"

/** The first screen: what is failing, what each vendor is doing now, and how to connect on a first visit. */
export const Overview = (): ReactElement => {
    const t = useTranslations("app.overview")
    const code = useTranslations("app.code")
    const labelsOf = useSlotLabels()
    const isPhone = useIsPhone()
    const router = navigation.useRouter()
    const read = useOverviewView()
    const clipboard = useCopy()
    const [copiedId, setCopiedId] = useState("")
    const codeLabels = { copy: code("copy"), copied: code("copied"), copyError: code("copyError") }
    return (
        <OverviewBase
            props={{
                words: {
                    attention: t("attention.title"),
                    steps: t("steps.title"),
                    stepDone: t("steps.done"),
                    vendors: t("vendorsTitle"),
                    shared: t("shared"),
                    vendor: t("columns.vendor"),
                    address: t("columns.address"),
                    webhook: t("columns.webhook"),
                    latest: t("columns.latest"),
                    mode: t("columns.mode"),
                    open: t("columns.open"),
                    webhookMissing: t(isPhone ? "webhookMissingPhone" : "webhookMissing"),
                    neverSent: t("neverSent"),
                    copied: code("copied"),
                    copyError: code("copyError"),
                    connect: t("connect.label"),
                    connectTitle: t("connect.title"),
                    connectDescription: t("connect.description"),
                    connectHref: APP_ROUTES.connect,
                    origins: t("originsTitle"),
                    originsCount: read.origins === undefined ? "" : t("domains", { count: read.origins.count }),
                },
                vendors: read.slot,
                labels: { ...labelsOf(t("empty")), error: t("error") },
                attention: read.attention,
                steps: read.steps,
                origins: read.origins?.code ?? "",
                codeLabels,
                isPhone,
                copy: { id: copiedId, state: clipboard.state },
                isReplaying: read.isReplaying,
                isRestoring: read.isRestoring,
            }}
            on={{
                command: (command) =>
                    "replay" in command ? read.replay(command.replay) : read.restore(command.restore),
                retry: read.reload,
                open: (id) => {
                    const vendor = VENDOR_IDS.find((each) => each === id)
                    if (vendor !== undefined) router.push(APP_ROUTES[vendor])
                },
                copy: (row) => {
                    setCopiedId(row.id)
                    void clipboard.copy(row.origin)
                },
            }}
        />
    )
}
