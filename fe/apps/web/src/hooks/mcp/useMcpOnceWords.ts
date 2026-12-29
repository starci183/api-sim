"use client"

import { useTranslations } from "next-intl"
import type { McpCopiedView, McpRevealWords } from "@/modules/types"
import type { McpScreen } from "./useMcpScreen"

/** The two views of a new key, in words. */
export interface McpOnceWords {
    readonly reveal: McpRevealWords
    readonly copied: McpCopiedView
}

/** The once-only view and the one after the copy. */
export const useMcpOnceWords = (screen: McpScreen): McpOnceWords => {
    const t = useTranslations("connect")
    const name = screen.reveal?.name ?? ""
    return {
        reveal: {
            title: t("reveal.title"),
            before: t("reveal.before", { name }),
            once: t("reveal.once"),
            after: t("reveal.after"),
            copyConfig: t("setup.copyConfig"),
            copyKey: screen.keyCopy === "copied" ? t("reveal.keyCopied") : t("reveal.copyKey"),
            close: t("reveal.close"),
            failed: screen.hasCopyFailed ? t("reveal.failed") : "",
        },
        copied: {
            title: t("copied.title"),
            body: t("copied.body", { name }),
            paste: t(`copied.paste.${screen.client}`),
            prompt: t("prompts.first"),
            copyPrompt: t("prompts.copy"),
            promptCopied: t("setup.copied"),
            done: t("copied.done"),
            again: screen.setupCopy === "copied" ? t("setup.copied") : t("copied.again"),
            isPromptCopied: screen.copiedPrompt === "first",
        },
    }
}
