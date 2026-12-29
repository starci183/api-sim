import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_BAR } from "./classNames"

/** What the foot is drawn from. */
type BankBarProps = { readonly view: BankView; readonly on: BankActions }

/** The foot of the home, for a bank that has one; sending, scanning and the history are the parts that work. */
export const BankBar = (props: BankBarProps): ReactElement | null => {
    if (props.view.theme.bar === "none") return null
    const isFloating = props.view.theme.bar === "float"
    return (
        <Fragment reason="external: a bank app">
            <nav className={BANK_BAR.bar} data-kind={props.view.theme.bar}>
                <span className={BANK_BAR.item} data-active="true">
                    <PhoneGlyph name={isFloating ? "bank/card" : "bank/home"} />
                    {isFloating ? null : props.view.words.homeTab}
                </span>
                <button
                    type="button"
                    className={BANK_BAR.item}
                    aria-label={props.view.words.transfer}
                    onClick={props.on.openForm}
                >
                    <PhoneGlyph name="bank/send" />
                    {isFloating ? null : props.view.words.transfer}
                </button>
                <button
                    type="button"
                    className={BANK_BAR.middle}
                    aria-label={props.view.words.scan}
                    onClick={props.on.openScan}
                >
                    <PhoneGlyph name="bank/scan" />
                </button>
                <button
                    type="button"
                    className={BANK_BAR.item}
                    aria-label={props.view.words.history}
                    onClick={props.on.openHistory}
                >
                    <PhoneGlyph name="bank/history" />
                    {isFloating ? null : props.view.words.history}
                </button>
                <span className={BANK_BAR.item}>
                    <PhoneGlyph name={isFloating ? "bank/search" : "bank/user"} />
                    {isFloating ? null : props.view.words.more}
                </span>
            </nav>
        </Fragment>
    )
}
