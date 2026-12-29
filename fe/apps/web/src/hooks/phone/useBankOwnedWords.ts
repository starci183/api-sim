"use client"

import type { BankTheme, BankWords } from "@/modules/types"
import { useBankOwnWords } from "./useBankOwnWords"
import { useBankWords } from "./useBankWords"

/** The fixed words of one bank app: the shared ones, with what the bank writes its own way over them. */
export const useBankOwnedWords = (theme: BankTheme): BankWords => {
    const words = useBankWords(theme)
    const own = useBankOwnWords(theme)
    return { ...words, ...own.words, acts: { ...words.acts, ...own.acts }, own: own.words ?? {} }
}
