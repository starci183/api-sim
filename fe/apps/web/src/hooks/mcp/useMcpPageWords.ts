"use client"

import { useTranslations } from "next-intl"
import { MCP_KEY_LIMIT, MCP_TOOL_NAMES } from "@/modules/config"
import type { McpFirstRunView, McpHeadView, McpPromptsView, McpToolsView } from "@/modules/types"

/** The sample sentences; the first is also the one offered after a copy. */
const PROMPTS = ["first", "second", "third", "fourth"] as const

/** The steps of the first run. */
const STEPS = ["first", "second", "third"] as const

/** What the page says around the keys and the setup. */
export interface McpPageWords {
    readonly head: McpHeadView
    readonly prompts: McpPromptsView
    readonly tools: McpToolsView
    readonly firstRun: McpFirstRunView
}

/** How the account stands. */
export interface McpPageState {
    readonly isFull: boolean
    readonly isLoading: boolean
    readonly copiedPrompt: string
}

/** The head, the sample sentences, the tools and the first run. */
export const useMcpPageWords = (state: McpPageState): McpPageWords => {
    const t = useTranslations("connect")
    return {
        head: {
            title: t("title"),
            lead: t("lead"),
            makeLabel: t("makeKey"),
            full: state.isFull ? t("full", { limit: MCP_KEY_LIMIT }) : "",
            sharedTitle: t("sharedTitle"),
            shared: t("shared"),
            isDisabled: state.isFull || state.isLoading,
        },
        prompts: {
            title: t("prompts.title"),
            copyLabel: t("prompts.copy"),
            copiedLabel: t("setup.copied"),
            items: PROMPTS.map((id) => ({ id, text: t(`prompts.${id}`) })),
            copiedId: state.copiedPrompt,
        },
        tools: {
            title: t("tools.title"),
            summary: t("tools.summary", { count: MCP_TOOL_NAMES.length }),
            all: t("tools.all", { count: MCP_TOOL_NAMES.length }),
            less: t("tools.less"),
            items: MCP_TOOL_NAMES.map((id) => ({ id, does: t(`tools.does.${id}`) })),
        },
        firstRun: {
            title: t("firstRun.title"),
            description: t("firstRun.description"),
            steps: STEPS.map((id) => ({
                id,
                label: t(`firstRun.${id}.label`),
                description: t(`firstRun.${id}.description`),
            })),
        },
    }
}
