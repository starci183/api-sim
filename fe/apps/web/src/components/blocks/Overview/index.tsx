"use client"

import { useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import { useIsPhone, useOverviewView } from "@/hooks/sim"
import { useCopy } from "@/hooks/reuseables"
import { useSlotLabels } from "@/hooks/slot"
import { OverviewBase } from "./component"

/** The first screen: what is failing, what each vendor is doing now, and the three steps of a first visit. */
export const Overview = (): ReactElement => {
    const t = useTranslations("app.overview")
    const code = useTranslations("app.code")
    const groups = useTranslations("app.shell.groups")
    const labelsOf = useSlotLabels()
    const isPhone = useIsPhone()
    const read = useOverviewView()
    const clipboard = useCopy()
    const [copiedId, setCopiedId] = useState("")
    return (
        <OverviewBase
            props={{
                words: {
                    attention: t("attention.title"),
                    steps: t("steps.title"),
                    stepDone: t("steps.done"),
                    shared: t("shared"),
                    groups: {
                        social: groups("social"),
                        sales: groups("sales"),
                        hotel: groups("hotel"),
                        accounting: groups("accounting"),
                        crm: groups("crm"),
                    },
                    open: t("open"),
                    webhookMissing: t("webhookMissing"),
                    neverSent: t("neverSent"),
                    copied: code("copied"),
                    copyError: code("copyError"),
                },
                vendors: read.slot,
                labels: { ...labelsOf(t("empty")), error: t("error") },
                attention: read.attention,
                steps: read.steps,
                isPhone,
                copy: { id: copiedId, state: clipboard.state },
                isReplaying: read.isReplaying,
                isRestoring: read.isRestoring,
            }}
            on={{
                command: (command) =>
                    "replay" in command ? read.replay(command.replay) : read.restore(command.restore),
                retry: read.reload,
                copy: (row) => {
                    setCopiedId(row.id)
                    void clipboard.copy(row.origin)
                },
            }}
        />
    )
}
