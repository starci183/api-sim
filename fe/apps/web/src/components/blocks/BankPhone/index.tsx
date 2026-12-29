"use client"

import type { ReactElement } from "react"
import { useBankPhone } from "@/hooks/phone"
import { useStoryBank } from "@/hooks/sim"
import { BankPhoneBase } from "./component"

/** The customer's bank app, live: a transfer made here is one SePay sees. */
export const BankPhone = (): ReactElement | null => {
    const bank = useStoryBank(useBankPhone())
    return bank === undefined ? null : <BankPhoneBase props={bank.props} on={bank.on} />
}
