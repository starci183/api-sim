"use client"

import { useTranslations } from "next-intl"
import { SETUP_SECTIONS, type VendorId } from "@/modules/config"
import type { SetupTab, Shop, SimulationVendorView } from "@/modules/types"
import { appGroup, bankGroup, declaredGroups, profileGroups, tabOf, type SetupWords } from "@/modules/setup"

/** The parts of a tab, and the words its fields are written in. */
export interface SetupRowsRead {
    readonly tab: SetupTab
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
    const nameIn = (path: string, fallback: string): string => {
        const key = `${vendor}.${path}`
        return names.has(key) ? names(key) : fallback
    }
    const words: SetupWords = {
        vendor,
        t,
        labelOf: (name) => {
            const own = `fields.${vendor}.${name}.title`
            if (t.has(own)) return t(own)
            const common = `shows.${name}`
            return t.has(common) ? t(common) : nameIn(`fields.${name}`, name)
        },
        noteOf: (name) => {
            const key = `fields.${vendor}.${name}.hint`
            return t.has(key) ? t(key) : ""
        },
        refusalOf: (field) => {
            const key = `fields.${vendor}.${field.key}.refusal`
            return t.has(key) ? t(key) : field.refusal
        },
        nameOf: (key) => nameIn(`fields.${key}`, key),
        hintOf: (field) => {
            const key = `hints.${vendor}.${field.key}`
            if (settings.has(key)) return settings(key)
            return field.kind === "toggle" ? settings("toggle") : ""
        },
        choicesOf: (field) =>
            (field.choices ?? []).map((id) => ({ id, label: nameIn(`choices.${field.key}.${id}`, id) })),
    }
    if (shop === undefined || view === undefined) return { tab: tabOf([]), words }
    const sections = SETUP_SECTIONS[vendor]
    // a vendor the web sets out no groups for has its tab drawn from the form it declares
    if (sections.length === 0 && view.accountForm !== null)
        return { tab: tabOf(declaredGroups(words, shop, view)), words }
    const banks = vendor === "sepay" ? [bankGroup(words, shop)] : []
    const groups = [...profileGroups(words, sections, shop, view), ...banks, appGroup(words, shop, view)]
    return { tab: tabOf(groups), words }
}
