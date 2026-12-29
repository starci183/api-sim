"use client"

import { useTranslations } from "next-intl"
import type { SimulationAction } from "@/modules/types"

/** A word of a field of an action, by its path; an empty string when nobody wrote it. */
export type ActionText = (action: SimulationAction, path: string, values?: Readonly<Record<string, string>>) => string

/** The words of a field: its action's own first, then those every action shares, then nothing. */
export const useActionText = (): ActionText => {
    const t = useTranslations("workbench")
    return (action, path, values = {}) => {
        const own = `actions.${action.id}.fields.${path}`
        const shared = `fields.${path}`
        if (t.has(own)) return t(own, values)
        return t.has(shared) ? t(shared, values) : ""
    }
}
