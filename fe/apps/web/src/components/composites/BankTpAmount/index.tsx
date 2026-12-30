import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import { BankLogo } from "@/components/leaves/BankLogo"
import { BankSum } from "@/components/leaves/BankSum"
import type { BankActions, BankView } from "@/modules/types"
import { TP_AMOUNT } from "./classNames"

/** What the sheet is drawn from. */
type BankTpAmountProps = { readonly view: BankView; readonly on: BankActions }

/** The amounts a tap writes. */
const CHIPS = [
    ["5000000", "5,000,000"],
    ["50000000", "50,000,000"],
    ["500000000", "500,000,000"],
] as const

/**
 * The sheet that rises over the chat: the account the money leaves, the amount, the words and the orange button. It stands while
 * the number pad is up or an amount is written; nothing is drawn before a receiver is named.
 */
export const BankTpAmount = (props: BankTpAmountProps): ReactElement | null => {
    const { view, on } = props
    if (view.payee === undefined || (!view.isPadUp && view.amount === "")) return null
    const close = (): void => {
        on.clearAmount()
        on.showPad(false)
    }
    return (
        <Fragment reason="external: a bank app">
            <div className={TP_AMOUNT.page}>
                <button type="button" className={TP_AMOUNT.close} aria-label={view.words.close} onClick={close}>
                    <PhoneGlyph name="bank/close" />
                </button>
                <span className={TP_AMOUNT.from}>
                    <BankLogo logo={view.theme.logo} statics={view.statics} part="list" height={16} />
                    {`${view.ownNumber} \u00b7 ${view.balance}`}
                </span>
                <div className={TP_AMOUNT.sum}>
                    <BankSum view={view} on={on} placeholder="0" />
                </div>
                {view.isShort ? <output>{view.words.short}</output> : null}
                <input
                    className={TP_AMOUNT.words}
                    autoComplete="off"
                    aria-label={view.words.content}
                    value={view.content}
                    onChange={(event) => on.writeContent(event.target.value)}
                />
                <button
                    type="button"
                    className={TP_AMOUNT.send}
                    aria-label={view.words.next}
                    disabled={!view.isReady}
                    onClick={on.review}
                >
                    <PhoneGlyph name="bank/send" />
                </button>
                {view.isPadUp ? (
                    <span className={TP_AMOUNT.chips}>
                        {CHIPS.map(([typed, written]) => (
                            <button key={typed} type="button" onClick={() => on.writeAmount(typed)}>
                                {written}
                            </button>
                        ))}
                    </span>
                ) : null}
            </div>
        </Fragment>
    )
}
