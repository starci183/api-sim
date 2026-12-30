import type { ReactElement } from "react"
import { BankAcbBook } from "@/components/composites/BankAcbBook"
import { BankAcbLine } from "@/components/composites/BankAcbLine"
import { BankBidvBook } from "@/components/composites/BankBidvBook"
import { BankBidvLine } from "@/components/composites/BankBidvLine"
import { BankDetail } from "@/components/composites/BankDetail"
import { BankLedger } from "@/components/composites/BankLedger"
import { BankLines } from "@/components/composites/BankLines"
import { BankMbBook } from "@/components/composites/BankMbBook"
import { BankMbLine } from "@/components/composites/BankMbLine"
import { BankTabbed } from "@/components/composites/BankTabbed"
import { BankTcBook } from "@/components/composites/BankTcBook"
import { BankTcLine } from "@/components/composites/BankTcLine"
import { BankTpBook } from "@/components/composites/BankTpBook"
import { BankTpLine } from "@/components/composites/BankTpLine"
import { BankVpBook } from "@/components/composites/BankVpBook"
import { BankVpLine } from "@/components/composites/BankVpLine"
import type { BankActions, BankPhoneView } from "@/modules/types"

const HISTORIES = {
    account: BankLedger,
    tabbed: BankTabbed,
    days: BankBidvBook,
    notices: BankAcbBook,
    statement: BankMbBook,
    lined: BankVpBook,
    dated: BankTcBook,
    talked: BankTpBook,
}

const DETAILS = {
    drawer: BankBidvLine,
    page: BankAcbLine,
    card: BankMbLine,
    status: BankVpLine,
    risen: BankTcLine,
    bubble: BankTpLine,
}
/** What a record page is drawn from. */
type BankRecordScreenProps = { readonly view: BankPhoneView; readonly on: BankActions }

/** The history, as the plain list or as the bank's own page. */
const History = (props: BankRecordScreenProps): ReactElement => {
    const { view, on } = props
    const { history } = view.theme.flow
    if (history === "list")
        return <BankLines lines={view.history} empty={view.words.noHistory} words={view.words.simulated} />
    const Page = HISTORIES[history]
    return <Page view={view} on={on} />
}

/** The history, or one transfer opened: the shared page, or the bank's own over its history. */
export const BankRecordScreen = (props: BankRecordScreenProps): ReactElement | null => {
    const { view, on } = props
    const { flow } = view.theme
    if (view.stage !== "detail") return <History view={view} on={on} />
    if (view.detail === undefined) return null
    if (flow.detail === undefined || flow.history === "list") return <BankDetail view={view} line={view.detail} />
    const Line = DETAILS[flow.detail]
    return (
        <>
            <History view={view} on={on} />
            <Line view={view} on={on} line={view.detail} />
        </>
    )
}
