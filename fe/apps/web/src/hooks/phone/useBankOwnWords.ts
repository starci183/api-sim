"use client"

import { useMessages } from "next-intl"
import type { BankTheme, BankWords } from "@/modules/types"

/** What one bank writes its own way: words that replace the shared ones and words only it has, and names of its things. */
export interface BankOwnWords {
    readonly words?: Readonly<Record<string, string>>
    readonly acts?: Readonly<Partial<BankWords["acts"]>>
}

/** What stands under a key of a part of the catalogue. */
const under = (part: unknown, key: string): unknown =>
    typeof part === "object" && part !== null ? Reflect.get(part, key) : undefined

const isOwnWords = (part: unknown): part is BankOwnWords => typeof part === "object" && part !== null

/** The words of one bank, from the catalogue under its id; none for a bank the catalogue does not name. */
export const useBankOwnWords = (theme: BankTheme): BankOwnWords => {
    const messages: unknown = useMessages()
    const found = ["phones", "bank", "own", theme.id].reduce((part, key) => under(part, key), messages)
    return isOwnWords(found) ? found : {}
}
