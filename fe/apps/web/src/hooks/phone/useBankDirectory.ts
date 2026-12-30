"use client"

import { useTranslations } from "next-intl"
import { DIRECTORY, logoOf, plainOf } from "@/modules/banks"
import type { BankEntry } from "@/modules/types"
import type { BankApp } from "./useBankApp"

/** The banks to pick from and the one picked. */
export interface BankDirectory {
    /** Narrowed by what was searched. */
    readonly directory: ReadonlyArray<BankEntry>
    readonly picked: BankEntry | undefined
}

/** A name as a search compares it. */
const soughtOf = (name: string): string => plainOf(name).toLowerCase()

/** The list of banks with their full names. */
export const useBankDirectory = (app: BankApp): BankDirectory => {
    const t = useTranslations("phones.bank.directory")
    const all: ReadonlyArray<BankEntry> = DIRECTORY.map((each) => ({
        ...each,
        full: t(each.code),
        logo: logoOf(each.code),
    }))
    const sought = soughtOf(app.search)
    return {
        // the person's own bank comes first in its own app
        directory: all
            .filter((each) => soughtOf(`${each.short} ${each.full}`).includes(sought))
            .toSorted((one, other) => Number(other.code === app.theme.id) - Number(one.code === app.theme.id)),
        picked: all.find((each) => each.code === app.bankCode),
    }
}
