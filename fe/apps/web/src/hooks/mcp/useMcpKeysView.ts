"use client"

import { useFormatter, useLocale, useTranslations } from "next-intl"
import { mapSlot } from "@/hooks/slot"
import type { DataSlot, McpKey, McpKeysView } from "@/modules/types"

/** The region of the keys, in words. */
export const useMcpKeysView = (slot: DataSlot<ReadonlyArray<McpKey>>): McpKeysView => {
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
                lastUsedAt: key.lastUsedAt,
                expires: key.expiresAt === null ? t("noExpiry") : t("expiresOn", { date: day(key.expiresAt) }),
            })),
        ),
        labels: { empty: t("errorTitle"), forbidden: t("errorTitle"), error: t("errorTitle"), retry: t("retry") },
        failedDescription: t("errorDescription"),
        words: { title: t("title"), used: t("used"), never: t("never"), revoke: t("revoke") },
        locale,
        count: "items" in slot ? slot.items?.length : undefined,
    }
}
