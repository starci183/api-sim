"use client"

import type { BankId, BankOwnWords, BankTheme } from "@/modules/types"
import { useBankBidvOwnWords } from "./useBankBidvOwnWords"
import { useBankAcbOwnWords } from "./useBankAcbOwnWords"
import { useBankMbOwnWords } from "./useBankMbOwnWords"
import { useBankVpOwnWords } from "./useBankVpOwnWords"
import { useBankTcOwnWords } from "./useBankTcOwnWords"
import { useBankTpOwnWords } from "./useBankTpOwnWords"

/** The words of one bank; none for a bank that only uses the shared ones. */
export const useBankOwnWords = (theme: BankTheme): BankOwnWords => {
    const bidv = useBankBidvOwnWords()
    const acb = useBankAcbOwnWords()
    const mbbank = useBankMbOwnWords()
    const vpbank = useBankVpOwnWords()
    const techcombank = useBankTcOwnWords()
    const tpbank = useBankTpOwnWords()
    const all: Readonly<Partial<Record<BankId, BankOwnWords>>> = { bidv, acb, mbbank, vpbank, techcombank, tpbank }
    return all[theme.id] ?? {}
}
