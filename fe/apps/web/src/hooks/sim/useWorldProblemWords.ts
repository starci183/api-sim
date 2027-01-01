"use client"

import { useTranslations } from "next-intl"
import type { WorldProblem } from "@/modules/types"

/** The codes of the server that have words here, each a key of `app.shop.problems`. */
const CODES = [
    "required",
    "type",
    "short",
    "long",
    "small",
    "large",
    "few",
    "many",
    "choice",
    "form",
    "unknown",
    "version",
    "double",
    "no-person",
    "no-picture",
    "no-account",
    "not-a-picture",
    "too-heavy",
    "too-small",
    "too-large",
    "time",
    "future",
    "place",
    "empty",
    "phone",
    "balance",
    "key",
    "key-taken",
    "shop-taken",
] as const

/** The value of a problem as words; a list is joined. */
const wordsOf = (value: unknown): string => (Array.isArray(value) ? value.join(", ") : String(value))

/** A mistake of a world file in the reader's language, by its code; an unknown code keeps the server's sentence. */
export const useWorldProblemWords = (): ((problem: WorldProblem) => string) => {
    const t = useTranslations("app.shop.problems")
    return (problem) => {
        const code = CODES.find((each) => each === problem.code)
        if (code === undefined) return problem.message
        const values = Object.fromEntries(Object.entries(problem.values).map(([key, value]) => [key, wordsOf(value)]))
        return t(code, values)
    }
}
