"use client"

import { useTranslations } from "next-intl"
import type { SlotLabels } from "@/modules/types"

/** The shared status words, with the region's own empty sentence. */
export const useSlotLabels = (): ((empty: string) => SlotLabels) => {
    const t = useTranslations("app.status")
    return (empty) => ({ empty, forbidden: t("forbidden"), error: t("error"), retry: t("retry") })
}
