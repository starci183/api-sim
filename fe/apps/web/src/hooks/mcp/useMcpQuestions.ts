"use client"

import { useLocale, useTranslations } from "next-intl"
import { MCP_KEY_LIMIT } from "@/modules/config"
import type { McpDialogView, McpLeaveView, McpRevokeView } from "@/modules/types"
import type { McpKeyProblem } from "./useMcpKeyCommands"
import type { McpScreen } from "./useMcpScreen"

/** The three questions the page asks, in words. */
export interface McpQuestions {
    readonly dialog: McpDialogView
    readonly revoke: McpRevokeView
    readonly leave: McpLeaveView
}

/** Naming a key, revoking one and leaving a key that was not copied. */
export const useMcpQuestions = (screen: McpScreen): McpQuestions => {
    const t = useTranslations("connect")
    const locale = useLocale()
    const { dialog, revoking } = screen
    const problemOf = (problem: McpKeyProblem | null, action: "make" | "revoke"): string => {
        if (problem === null) return ""
        return problem === "limit" ? t("full", { limit: MCP_KEY_LIMIT }) : t(`${action}.failed`)
    }
    const lastUsedAt = revoking?.lastUsedAt ?? ""
    const name = revoking?.name ?? ""
    return {
        dialog: {
            isOpen: dialog.isOpen,
            title: t("make.title"),
            label: t("make.label"),
            placeholder: t("make.placeholder"),
            name: dialog.name,
            errorMessage: dialog.errorMessage ?? "",
            problem: problemOf(dialog.problem, "make"),
            cancel: t("make.cancel"),
            submit: t("makeKey"),
            close: t("make.close"),
            isPending: dialog.isPending,
        },
        revoke: {
            isOpen: revoking !== undefined,
            title: t("revoke.title", { name }),
            description: lastUsedAt === "" ? t("revoke.unused") : t("revoke.used", { name }),
            lastUsedAt,
            afterTime: t("revoke.afterUse"),
            locale,
            problem: problemOf(screen.revokeProblem, "revoke"),
            keep: t("revoke.keep"),
            confirm: t("revoke.confirm"),
        },
        leave: {
            isOpen: screen.reveal?.isLeaving === true,
            title: t("leave.title"),
            description: t("leave.description"),
            stay: t("leave.stay"),
            confirm: t("leave.confirm"),
        },
    }
}
