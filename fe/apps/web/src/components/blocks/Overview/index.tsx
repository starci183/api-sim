"use client"

import { useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import { useOverviewView } from "@/hooks/sim"
import { useCopy } from "@/hooks/reuseables"
import { useSlotLabels } from "@/hooks/slot"
import { OverviewBase } from "./component"

/** The first screen: what a vendor gave up on, the three steps of a first visit and the address of every vendor. */
export const Overview = (): ReactElement => {
    const t = useTranslations("app.overview")
    const code = useTranslations("app.code")
    const groups = useTranslations("app.shell.groups")
    const labelsOf = useSlotLabels()
    const read = useOverviewView()
    const clipboard = useCopy()
    const [copiedId, setCopiedId] = useState("")
    return (
        <OverviewBase
            props={{
                words: {
                    resend: t("broken.resend"),
                    openLog: t("broken.log"),
                    addresses: t("addresses"),
                    steps: t("steps.title"),
                    stepDone: t("steps.done"),
                    groups: {
                        social: groups("social"),
                        travel: groups("travel"),
                        sales: groups("sales"),
                        crm: groups("crm"),
                    },
                    copied: code("copied"),
                    copyError: code("copyError"),
                },
                vendors: read.slot,
                labels: { ...labelsOf(t("empty")), error: t("error") },
                broken: read.attention.broken,
                steps: read.steps,
                copy: { id: copiedId, state: clipboard.state },
                isReplaying: read.isReplaying,
            }}
            on={{
                replay: read.replay,
                retry: read.reload,
                copy: (row) => {
                    setCopiedId(row.id)
                    void clipboard.copy(row.origin)
                },
            }}
        />
    )
}
