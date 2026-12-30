import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankSum } from "@/components/leaves/BankSum"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { ACB_ORDER } from "./classNames"

/** What the order is drawn from. */
type BankAcbOrderProps = { readonly view: BankView; readonly on: BankActions }

/** How many letters ACB lets the transfer text have. */
const LENGTH = 50

/** The receiver: the bank, then the way it goes, the number and the name. */
const Receiver = (props: BankAcbOrderProps): ReactElement => {
    const { view, on } = props
    return (
        <>
            <span className={ACB_ORDER.head}>
                <b>{view.words.receiverTitle}</b>
                <button
                    type="button"
                    className={ACB_ORDER.contacts}
                    aria-label={view.words.contacts}
                    onClick={() => on.openSheet("contacts")}
                >
                    <PhoneGlyph name="bank/book" />
                </button>
            </span>
            <button type="button" className={ACB_ORDER.bank} onClick={() => on.openSheet("banks")}>
                <span>
                    <small>{view.words.own.bankName}</small>
                    <span>{view.picked?.short ?? view.words.chooseBank}</span>
                </span>
                <PhoneGlyph name="bank/menu" />
            </button>
            <div className={ACB_ORDER.card}>
                <div className={ACB_ORDER.kinds}>
                    <button type="button" className={ACB_ORDER.kind} aria-pressed="true">
                        <PhoneGlyph name="bank/rocket" />
                        {view.words.own.fast}
                    </button>
                    <button type="button" className={ACB_ORDER.kind} onClick={() => on.act("more")}>
                        {view.words.own.normal}
                    </button>
                </div>
                <label className={ACB_ORDER.field}>
                    <small>{view.words.own.numberName}</small>
                    <span>
                        <input
                            inputMode="numeric"
                            autoComplete="off"
                            value={view.typed}
                            onChange={(event) => on.writeNumber(event.target.value)}
                        />
                        <PhoneGlyph name="bank/user" />
                    </span>
                </label>
                {view.payee === undefined ? null : (
                    <span className={ACB_ORDER.name}>
                        <small>{view.words.holder}</small>
                        <b>{view.payee.holder}</b>
                    </span>
                )}
            </div>
        </>
    )
}

/** The amount under its own name, and the card of the transfer text with what is left of its length. */
const Deal = (props: BankAcbOrderProps): ReactElement => (
    <>
        <span className={ACB_ORDER.label}>{props.view.words.amount}</span>
        <div className={ACB_ORDER.amount}>
            <BankSum view={props.view} on={props.on} placeholder="0" />
            <span>{`${props.view.words.fee}: ${props.view.words.free}`}</span>
            {props.view.isShort ? <output>{props.view.words.short}</output> : null}
        </div>
        <label className={ACB_ORDER.words}>
            <small>{props.view.words.content}</small>
            <span>
                <input
                    autoComplete="off"
                    maxLength={LENGTH}
                    value={props.view.content}
                    onChange={(event) => props.on.writeContent(event.target.value)}
                />
                <button type="button" aria-label={props.view.words.close} onClick={() => props.on.writeContent("")}>
                    <PhoneGlyph name="bank/close" />
                </button>
            </span>
            <small>{props.view.words.own.left?.replace("{count}", String(LENGTH - props.view.content.length))}</small>
        </label>
    </>
)

/** ACB's order: the account it leaves, the receiver, the amount, the text and the way on. */
export const BankAcbOrder = (props: BankAcbOrderProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <div className={ACB_ORDER.scroll}>
            <button type="button" className={ACB_ORDER.source} onClick={() => props.on.act("more")}>
                <span>
                    <span>{`${props.view.words.own.accountName} ${props.view.ownNumber}`}</span>
                    <b>{props.view.balance}</b>
                </span>
                <PhoneGlyph name="bank/caret" />
            </button>
            <Receiver view={props.view} on={props.on} />
            <Deal view={props.view} on={props.on} />
            {props.view.isPadUp ? null : (
                <button
                    type="button"
                    className={ACB_ORDER.next}
                    disabled={!props.view.isReady}
                    onClick={props.on.review}
                >
                    {props.view.words.next}
                </button>
            )}
        </div>
    </Fragment>
)
