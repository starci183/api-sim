import type { ReactElement } from "react"
import { BankAcbBanks } from "@/components/composites/BankAcbBanks"
import { BankSheet } from "@/components/composites/BankSheet"
import { BankTcBanks } from "@/components/composites/BankTcBanks"
import { BankVpBanks } from "@/components/composites/BankVpBanks"
import type { BankActions, BankPhoneView } from "@/modules/types"

const BANK_PAGES = { lettered: BankAcbBanks, rows: BankVpBanks, asked: BankTcBanks }

/** What the sheet over the order is drawn from. */
type BankSheetScreenProps = { readonly view: BankPhoneView; readonly on: BankActions }

/** The sheet over the order: the bank's own page of banks where it has one, else the shared sheet. */
export const BankSheetScreen = (props: BankSheetScreenProps): ReactElement => {
    const { view, on } = props
    const page = view.theme.flow.banks
    if (view.sheet !== "banks" || page === undefined) return <BankSheet view={view} on={on} />
    const Banks = BANK_PAGES[page]
    return <Banks view={view} on={on} />
}
