import type { ReactElement } from "react"
import { BankAcbBanks } from "@/components/composites/BankAcbBanks"
import { BankAcbBook } from "@/components/composites/BankAcbBook"
import { BankAcbCheck } from "@/components/composites/BankAcbCheck"
import { BankAcbHome } from "@/components/composites/BankAcbHome"
import { BankAcbLine } from "@/components/composites/BankAcbLine"
import { BankAcbOrder } from "@/components/composites/BankAcbOrder"
import { BankBidvBook } from "@/components/composites/BankBidvBook"
import { BankBidvCheck } from "@/components/composites/BankBidvCheck"
import { BankBidvHome } from "@/components/composites/BankBidvHome"
import { BankBidvLine } from "@/components/composites/BankBidvLine"
import { BankBidvOrder } from "@/components/composites/BankBidvOrder"
import { BankLens } from "@/components/composites/BankLens"
import { BankReceivers } from "@/components/composites/BankReceivers"
import type { BankActions, BankId, BankLine, BankPhoneView, BankStep } from "@/modules/types"

/** What a screen of a bank is drawn from. */
type ScreenProps = { readonly view: BankPhoneView; readonly on: BankActions }

/** What one opened line is drawn from. */
type LineProps = ScreenProps & { readonly line: BankLine }

/** A screen of a bank. */
type Screen = (props: ScreenProps) => ReactElement

/** The screens of a bank drawn by composites of its own, where the shared ones do not have its shapes. */
export type OwnBank = {
    readonly Home: Screen
    readonly Order: Screen
    readonly Check: Screen
    readonly History: Screen
    readonly Line: (props: LineProps) => ReactElement
    /** The list of banks, where the bank shows it as a page of its own instead of the shared sheet. */
    readonly Banks?: Screen
    /** Whether the head over the receipt is dark, so the status bar over it takes white ink. */
    readonly isDarkHead?: boolean
}

/** The banks that draw their own screens. */
export const OWN: Readonly<Partial<Record<BankId, OwnBank>>> = {
    bidv: {
        Home: BankBidvHome,
        Order: BankBidvOrder,
        Check: BankBidvCheck,
        History: BankBidvBook,
        Line: BankBidvLine,
        isDarkHead: true,
    },
    acb: {
        Home: BankAcbHome,
        Order: BankAcbOrder,
        Check: BankAcbCheck,
        History: BankAcbBook,
        Line: BankAcbLine,
        Banks: BankAcbBanks,
    },
}

/** Which bank draws its own screens, and what they are drawn from. */
type OwnProps = { readonly view: BankPhoneView; readonly on: BankActions; readonly own: OwnBank }

/** A screen of a bank that draws its own. */
export const Own = (props: OwnProps): ReactElement => {
    const { own, on, view } = props
    const stage: BankStep | "loading" = view.stage
    if (stage === "scan") return <BankLens view={view} on={on} />
    if (stage === "receivers") return <BankReceivers view={view} on={on} />
    if (stage === "form") return <own.Order view={view} on={on} />
    if (stage === "confirm") return <own.Check view={view} on={on} />
    if (stage === "history") return <own.History view={view} on={on} />
    if (stage === "detail" && view.detail !== undefined)
        return (
            <>
                <own.History view={view} on={on} />
                <own.Line view={view} on={on} line={view.detail} />
            </>
        )
    return <own.Home view={view} on={on} />
}
