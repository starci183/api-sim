"use client"

import { useTranslations } from "next-intl"
import { useFocusHome } from "@/hooks/effects"
import { useIsPhone } from "@/hooks/sim"
import { MCP_KEY_LIMIT } from "@/modules/config"
import type { McpKeysView, McpSetupView } from "@/modules/types"
import { useMcpKeys, type McpKeysRead } from "./useMcpKeys"
import { useMcpKeysView } from "./useMcpKeysView"
import { useMcpOnceWords, type McpOnceWords } from "./useMcpOnceWords"
import { useMcpPageWords, type McpPageWords } from "./useMcpPageWords"
import { useMcpQuestions, type McpQuestions } from "./useMcpQuestions"
import { useMcpScreen, type McpScreen } from "./useMcpScreen"
import { useMcpSetupView } from "./useMcpSetupView"

/** Where the reader stands on the page. */
type McpStage = "keys" | "limit" | "first-run" | "reveal" | "copied"

/** Everything the page draws from and reports to. */
interface McpConnect extends McpPageWords, McpOnceWords, McpQuestions {
    readonly stage: McpStage
    readonly isPhone: boolean
    readonly keys: McpKeysView
    readonly setup: McpSetupView
    readonly screen: McpScreen
    readonly reload: McpKeysRead["reload"]
    readonly askRevoke: (id: string) => void
    readonly copyPrompt: (id: string) => void
}

/** Where a reader goes on at each stage, when what had the focus is gone: the words of a heading or a button there. */
const homeOf = (stage: McpStage, page: McpPageWords & McpOnceWords, keysTitle: string): string => {
    if (stage === "reveal") return page.reveal.title
    if (stage === "copied") return page.copied.title
    return stage === "first-run" ? page.head.makeLabel : keysTitle
}

/** The keys, the picked program and the key on screen, put into words. */
export const useMcpConnect = (): McpConnect => {
    const t = useTranslations("connect.prompts")
    const isPhone = useIsPhone()
    const read = useMcpKeys()
    const screen = useMcpScreen()
    const list = "items" in read.slot ? read.slot.items : undefined
    const count = list?.length
    const isFull = count !== undefined && count >= MCP_KEY_LIMIT
    const stageOf = (): McpStage => {
        if (screen.reveal !== null) return screen.reveal.isSetupCopied ? "copied" : "reveal"
        if (count === 0) return "first-run"
        return isFull ? "limit" : "keys"
    }
    const isLoading = read.slot.isLoading === true
    const stage = stageOf()
    const keys = useMcpKeysView(read.slot)
    const page = {
        ...useMcpPageWords({ isFull, isLoading, copiedPrompt: screen.copiedPrompt }),
        ...useMcpOnceWords(screen),
    }
    useFocusHome(count === undefined ? undefined : `${stage} ${count}`, homeOf(stage, page, keys.words.title))
    return {
        ...page,
        ...useMcpQuestions(screen),
        stage,
        isPhone,
        keys,
        setup: useMcpSetupView(screen, isPhone),
        screen,
        reload: read.reload,
        askRevoke: (id) => {
            const key = list?.find((each) => each.id === id)
            if (key !== undefined) screen.askRevoke(key)
        },
        copyPrompt: (id) => {
            if (id === "first" || id === "second" || id === "third" || id === "fourth")
                void screen.copyPrompt(id, t(id))
        },
    }
}
