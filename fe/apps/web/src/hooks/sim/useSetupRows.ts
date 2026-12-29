"use client"

import { useFormatter, useTranslations } from "next-intl"
import { SETUP_SECTIONS, type VendorId } from "@/modules/config"
import type { SetupGroup, Shop, SimulationVendorView } from "@/modules/types"
import { appGroup, bankGroup, profileGroups, type SetupWords } from "@/modules/setup"

/** The groups of a tab, and the words the editor of one of them needs. */
export interface SetupRowsRead {
    readonly groups: ReadonlyArray<SetupGroup>
    readonly words: SetupWords
}

/** The groups of one vendor's tab: what customers see there, then what connects the app. */
export const useSetupRows = (
    vendor: VendorId,
    shop: Shop | undefined,
    view: SimulationVendorView | undefined,
): SetupRowsRead => {
    const t = useTranslations("workbench.setup")
    const settings = useTranslations("workbench.settings")
    const names = useTranslations("vendors")
    const format = useFormatter()
    const nameIn = (path: string, fallback: string): string => {
        const key = `${vendor}.${path}`
        return names.has(key) ? names(key) : fallback
    }
    const words: SetupWords = {
        vendor,
        t,
        profileHint: (field) => {
            const key = `fields.${vendor}.${field}.hint`
            return t.has(key) ? t(key) : ""
        },
        followers: (count) => format.number(count),
        nameOf: (key) => nameIn(`fields.${key}`, key),
        hintOf: (field) => {
            const key = `hints.${vendor}.${field.key}`
            if (settings.has(key)) return settings(key)
            return field.kind === "toggle" ? settings("toggle") : ""
        },
        choicesOf: (field) =>
            (field.choices ?? []).map((id) => ({ id, label: nameIn(`choices.${field.key}.${id}`, id) })),
    }
    if (shop === undefined || view === undefined) return { groups: [], words }
    const banks = vendor === "sepay" ? [bankGroup(words, shop)] : []
    const groups = [...profileGroups(words, SETUP_SECTIONS[vendor], shop), ...banks, appGroup(words, shop, view)]
    return { groups, words }
}
