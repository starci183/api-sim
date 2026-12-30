"use client"

import { useTranslations } from "next-intl"
import type { McpSetupView } from "@/modules/types"
import { authorizationOf, KEY_PLACEHOLDER, MCP_CLIENTS } from "./mcp.shared"
import type { McpScreen } from "./useMcpScreen"

/** The word of the phone's copy button after each outcome. */
const PHONE_COPY = { idle: "copyConfig", copied: "copied", failed: "copyError" } as const

/** The tabs and the setup text of the picked program, with the new key in it while it is on screen. */
export const useMcpSetupView = (screen: McpScreen, isPhone: boolean): McpSetupView => {
    const t = useTranslations("connect")
    const { client, reveal } = screen
    const isRevealed = reveal !== null
    const hint = t(`hint.${client}`)
    const authorization = authorizationOf(reveal === null ? KEY_PLACEHOLDER : reveal.key)
    return {
        words: {
            title: t("setupTitle"),
            tabs: t("setup.tabs"),
            copyConfig: t("setup.copyConfig"),
            copy: t("setup.copy"),
            copied: t("setup.copied"),
            copyError: t("setup.copyError"),
            address: t("setup.address"),
            header: t("setup.header"),
            copyAddress: t("setup.copyAddress"),
            copyHeader: t("setup.copyHeader"),
        },
        tabs: MCP_CLIENTS.map((id) => ({ id, label: t(`clients.${id}`) })),
        client,
        hint: isRevealed ? hint : `${hint} ${t("hint.replace")}`,
        text: isRevealed ? screen.revealedText : screen.sample,
        fields: client === "other" ? { url: screen.url, authorization } : null,
        isCopyable: !isRevealed && !isPhone,
        phoneCopy: !isPhone || isRevealed ? "" : t(`setup.${PHONE_COPY[screen.setupCopy]}`),
    }
}
