"use client"

import { useTranslations } from "next-intl"
import type { WorldProblem } from "@/modules/types"

/** The value of a problem as words; a list is joined. */
const wordsOf = (value: unknown): string => (Array.isArray(value) ? value.join(", ") : String(value))

/** A mistake of a world file in the reader's language, by its code; an unknown code keeps the server's sentence. */
export const useWorldProblemWords = (): ((problem: WorldProblem) => string) => {
    const t = useTranslations("app.shop.problems")
    return (problem) => {
        if (!t.has(problem.code)) return problem.message
        const values = Object.fromEntries(Object.entries(problem.values).map(([key, value]) => [key, wordsOf(value)]))
        return t(problem.code, values)
    }
}
