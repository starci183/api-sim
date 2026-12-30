"use client"

import { useTranslations } from "next-intl"
import { useState, type ReactElement } from "react"
import { useCopy } from "@/hooks/reuseables"
import { mcpUrl } from "@/modules/config"
import { APP_ROUTES } from "@/modules/routes"
import { AssistantSamplesBase } from "./component"

const SENTENCE_IDS = ["first", "second", "third"] as const

/** The public page's look at working through an AI: what one may say to it, and the address it connects to. */
export const AssistantSamples = (): ReactElement => {
    const t = useTranslations("app.landing.assistant")
    const { state, copy } = useCopy()
    const [copiedId, setCopiedId] = useState("")
    const sentences = SENTENCE_IDS.map((id) => ({ id, text: t(id) }))
    return (
        <AssistantSamplesBase
            props={{
                sentences: {
                    title: t("title"),
                    items: sentences,
                    copiedId: state === "copied" ? copiedId : "",
                    copyLabel: t("copy"),
                    copiedLabel: t("copied"),
                },
                how: t("how"),
                addressLabel: t("address"),
                address: mcpUrl(),
                copyAddressLabel: t("copyAddress"),
                copyErrorLabel: t("copyError"),
                needs: t("needs"),
                connectLabel: t("connect"),
                connectHref: APP_ROUTES.connect,
            }}
            on={{
                copy: (id) => {
                    setCopiedId(id)
                    void copy(sentences.find((sentence) => sentence.id === id)?.text ?? "")
                },
            }}
        />
    )
}
