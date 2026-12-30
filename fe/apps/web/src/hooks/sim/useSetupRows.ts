"use client"

import { useFormatter, useTranslations } from "next-intl"
import { SETUP_SECTIONS, type VendorId } from "@/modules/config"
import type { SetupGroup, Shop, SimulationVendorView } from "@/modules/types"
import { appGroup, bankGroup, declaredGroups, profileGroups, type SetupWords } from "@/modules/setup"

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
        followers: (count) => format.number(count),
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
    if (shop === undefined || view === undefined) return { groups: [], words }
    const sections = SETUP_SECTIONS[vendor]
    // a vendor the web sets out no groups for has its tab drawn from the form it declares
    if (sections.length === 0 && view.accountForm !== null) return { groups: declaredGroups(words, shop, view), words }
    const banks = vendor === "sepay" ? [bankGroup(words, shop)] : []
    const groups = [...profileGroups(words, sections, shop, view), ...banks, appGroup(words, shop, view)]
    return { groups, words }
}
