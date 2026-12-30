"use client"

import { useFormatter, useLocale, useTranslations } from "next-intl"
import { mapSlot } from "@/hooks/slot"
import { MCP_KEY_LIMIT } from "@/modules/config"
import type { DataSlot, McpKey, McpKeysView } from "@/modules/types"

/** The region of the keys, in words. */
export const useMcpKeysView = (slot: DataSlot<ReadonlyArray<McpKey>>, isFull: boolean): McpKeysView => {
    const t = useTranslations("connect.keys")
    const locale = useLocale()
    const format = useFormatter()
    const day = (instant: string): string =>
        format.dateTime(new Date(instant), { day: "2-digit", month: "2-digit", year: "numeric" })
    return {
        slot: mapSlot(slot, (items) =>
            items.map((key) => ({
                id: key.id,
                name: key.name,
                created: day(key.createdAt),
                lastUsedAt: key.lastUsedAt,
                expires: key.expiresAt === null ? t("noExpiry") : day(key.expiresAt),
            })),
        ),
        labels: { empty: t("errorTitle"), forbidden: t("errorTitle"), error: t("errorTitle"), retry: t("retry") },
        failedDescription: t("errorDescription"),
        words: {
            title: t("title"),
            name: t("name"),
            created: t("created"),
            lastUsed: t("lastUsed"),
            expires: t("expires"),
            actions: t("actions"),
            never: t("never"),
            revoke: t("revoke"),
        },
        locale,
        meta: isFull ? t("count", { count: MCP_KEY_LIMIT, limit: MCP_KEY_LIMIT }) : "",
    }
}
