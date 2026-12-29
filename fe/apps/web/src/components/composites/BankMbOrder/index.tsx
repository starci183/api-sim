import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankField } from "@/components/leaves/BankField"
import { BankLogo } from "@/components/leaves/BankLogo"
import { BankSum } from "@/components/leaves/BankSum"
import { PhoneGlyph } from "@/components/leaves/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { MB_ORDER } from "./classNames"

/** What the order is drawn from. */
type BankMbOrderProps = { readonly view: BankView; readonly on: BankActions }

/** The amounts a tap writes, offered over the keyboard. */
const CHIPS = [
    ["1000000", "1,000,000"],
    ["10000000", "10,000,000"],
    ["100000000", "100,000,000"],
] as const

/** The receiver: one card of three rows, the bank, the number and the name. */
const Receiver = (props: BankMbOrderProps): ReactElement => {
    const { view, on } = props
    const logo = view.picked?.logo ?? null
    return (
        <div className={MB_ORDER.to}>
            <button type="button" className={MB_ORDER.bank} onClick={() => on.openSheet("banks")}>
                <span className={MB_ORDER.logo} aria-hidden="true">
                    {logo === null ? (
                        <PhoneGlyph name="bank/bank" />
                    ) : (
                        <BankLogo logo={logo} statics={view.statics} part="mark" height={20} />
                    )}
                </span>
                <span>
                    <small>{view.words.own.bankName}</small>
                    <span>{view.picked?.short ?? view.words.chooseBank}</span>
                </span>
                <PhoneGlyph name="bank/caret" />
            </button>
            <BankField
                row={MB_ORDER.number}
                label={view.words.own.numberName}
                value={view.typed}
                onWrite={on.writeNumber}
                isNumber
                trail={
                    <>
                        <button type="button" aria-label={view.words.close} onClick={() => on.writeNumber("")}>
                            <PhoneGlyph name="bank/close" />
                        </button>
                        <button
                            type="button"
                            className={MB_ORDER.contacts}
                            aria-label={view.words.contacts}
                            onClick={() => on.openSheet("contacts")}
                        >
                            <PhoneGlyph name="bank/book" />
                        </button>
                    </>
                }
            />
            {view.payee === undefined ? null : <span className={MB_ORDER.name}>{view.payee.holder}</span>}
        </div>
    )
}

/** The amount in its box with its words under it, and the card of the transfer text. */
const Deal = (props: BankMbOrderProps): ReactElement => (
    <>
        <div className={MB_ORDER.amount} data-up={props.view.isPadUp}>
            <BankSum view={props.view} on={props.on} placeholder="0" />
            <PhoneGlyph name="bank/info" />
        </div>
        {props.view.isShort ? <output className={MB_ORDER.spelled}>{props.view.words.short}</output> : null}
        {props.view.spelled === "" ? null : <span className={MB_ORDER.spelled}>{props.view.spelled}</span>}
        <BankField
            row={MB_ORDER.words}
            label={props.view.words.content}
            value={props.view.content}
            onWrite={props.on.writeContent}
            trail={
                <button type="button" aria-label={props.view.words.close} onClick={() => props.on.writeContent("")}>
                    <PhoneGlyph name="bank/close" />
                </button>
            }
        />
    </>
)

/** MB's order: where the money comes from, where it goes, the amount, the text and the two pills. */
export const BankMbOrder = (props: BankMbOrderProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={MB_ORDER.scroll}>
                <b className={MB_ORDER.head}>{view.words.own.from}</b>
                <button type="button" className={MB_ORDER.source} onClick={() => on.act("more")}>
                    <span>
                        <small>{view.words.own.accountName}</small>
                        <b>{view.balance}</b>
                    </span>
                    <PhoneGlyph name="bank/caret" />
                </button>
                <b className={MB_ORDER.head}>{view.words.own.to}</b>
                <Receiver view={view} on={on} />
                <Deal view={view} on={on} />
                {view.isPadUp ? (
                    <span className={MB_ORDER.chips}>
                        {CHIPS.map(([chip, written]) => (
                            <button key={chip} type="button" onClick={() => on.writeAmount(chip)}>
                                {written}
                            </button>
                        ))}
                    </span>
                ) : (
                    <span className={MB_ORDER.foot}>
                        <button type="button" className={MB_ORDER.back} onClick={on.back}>
                            {view.words.own.goBack}
                        </button>
                        <button type="button" className={MB_ORDER.next} disabled={!view.isReady} onClick={on.review}>
                            {view.words.next}
                        </button>
                    </span>
                )}
            </div>
        </Fragment>
    )
}
