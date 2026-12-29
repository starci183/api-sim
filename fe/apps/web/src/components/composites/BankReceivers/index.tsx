import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph } from "@/components/leaves/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_RECEIVERS } from "./classNames"

/** What the list of receivers is drawn from. */
type BankReceiversProps = { readonly view: BankView; readonly on: BankActions }

/** Who to send to, before the order: a new one, or one of the list. */
export const BankReceivers = (props: BankReceiversProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <button type="button" className={BANK_RECEIVERS.entry} onClick={props.on.openForm}>
            {props.view.words.newReceiver}
        </button>
        <button type="button" className={BANK_RECEIVERS.entry} onClick={props.on.pasteContent}>
            {props.view.words.paste}
        </button>
        <div className={BANK_RECEIVERS.tabs}>
            {[props.view.words.contacts, props.view.words.recentTab, props.view.words.ownTab].map((name, at) => (
                <button
                    key={name}
                    type="button"
                    className={BANK_RECEIVERS.tab}
                    aria-pressed={at === 0}
                    onClick={() => (at === 0 ? undefined : props.on.act("more"))}
                >
                    {name}
                </button>
            ))}
        </div>
        <button type="button" className={BANK_RECEIVERS.search} onClick={() => props.on.act("more")}>
            <PhoneGlyph name="bank/search" />
            {props.view.words.search}
        </button>
        <div className={BANK_RECEIVERS.card}>
            {props.view.payees.map((payee) => (
                <button
                    key={payee.id}
                    type="button"
                    className={BANK_RECEIVERS.row}
                    onClick={() => {
                        props.on.choose(payee.id)
                        props.on.openForm()
                    }}
                >
                    <span className={BANK_RECEIVERS.face} aria-hidden="true">
                        <PhoneGlyph name="bank/bank" />
                    </span>
                    <span>
                        <b>{payee.holder}</b>
                        <small>
                            {payee.number} · {payee.bank}
                        </small>
                    </span>
                </button>
            ))}
        </div>
    </Fragment>
)
