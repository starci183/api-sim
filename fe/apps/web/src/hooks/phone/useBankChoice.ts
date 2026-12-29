"use client"

import { useTranslations } from "next-intl"
import { useCurrentProfile } from "@/hooks/sim"
import { useBankStore } from "@/hooks/zustand/bank"
import { BANKS, bankThemeOf } from "@/modules/banks"
import { staticsUrl, type VendorId } from "@/modules/config"
import type { BankChoice, BankId } from "@/modules/types"

/** The choice of a bank, and the way to make it. */
export interface BankChooser {
    readonly view: BankChoice
    readonly choose: (bank: BankId) => void
}

/** Which bank the played person pays with, kept for each person; only SePay's preview asks. */
export const useBankChoice = (vendor: VendorId): BankChooser | undefined => {
    const t = useTranslations("phones.bank")
    const { profile } = useCurrentProfile()
    const chosen = useBankStore((state) => state.banks[profile?.id ?? ""])
    const choose = useBankStore((state) => state.choose)
    if (vendor !== "sepay" || profile === undefined) return undefined
    return {
        view: {
            title: t("picker"),
            of: t("of", { name: profile.name }),
            statics: staticsUrl(),
            banks: BANKS,
            chosen: bankThemeOf(chosen).id,
        },
        choose: (bank) => choose(profile.id, bank),
    }
}
