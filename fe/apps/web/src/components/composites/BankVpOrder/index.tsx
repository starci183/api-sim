import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankField } from "@/components/leaves/BankField"
import { BankLogo } from "@/components/leaves/BankLogo"
import { BankPicked } from "@/components/leaves/BankPicked"
import { BankSum } from "@/components/leaves/BankSum"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { VP_ORDER } from "./classNames"

/** What the order is drawn from. */
type BankVpOrderProps = { readonly view: BankView; readonly on: BankActions }

/** How many letters the transfer text may hold. */
const ROOM = 160

/** The offers under the text, none of them played. */
const EXTRAS = ["giftCard", "promo", "schedule"] as const

/** The receiver: the bank, the number, the name once found and the switch that keeps them. */
const Receiver = (props: BankVpOrderProps): ReactElement => {
    const { view, on } = props
    return (
        <div className={VP_ORDER.to}>
            <b className={VP_ORDER.label}>{view.words.own.toTitle}</b>
            <BankPicked
                row={VP_ORDER.bank}
                isAsking={view.picked === undefined}
                mark={
                    <BankLogo
                        logo={view.picked?.logo ?? null}
                        statics={view.statics}
                        part="list"
                        height={22}
                        place={VP_ORDER.logo}
                    />
                }
                label={view.picked?.short ?? view.words.chooseBank}
                tail={<PhoneGlyph name="bank/caret" />}
                onPress={() => on.openSheet("banks")}
            />
            <BankField
                row={VP_ORDER.field}
                label={view.words.own.numberName}
                value={view.typed}
                onWrite={on.writeNumber}
                isNumber
                trail={
                    <button
                        type="button"
                        className={VP_ORDER.contacts}
                        aria-label={view.words.contacts}
                        onClick={() => on.openSheet("contacts")}
                    >
                        <PhoneGlyph name="bank/book" />
                    </button>
                }
            />
            {view.payee === undefined ? null : (
                <>
                    <span className={VP_ORDER.holder}>
                        <small>{view.words.holder}</small>
                        {view.payee.holder}
                    </span>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={view.isSaved}
                        className={VP_ORDER.save}
                        onClick={on.toggleSaved}
                    >
                        {view.words.own.save}
                        <span className={VP_ORDER.switch} aria-hidden="true" />
                    </button>
                </>
            )}
        </div>
    )
}

/** The amount with its round money mark, the text with its count and the offers. */
const Deal = (props: BankVpOrderProps): ReactElement => (
    <>
        <div className={VP_ORDER.amount}>
            <small>{props.view.words.amount}</small>
            <BankSum view={props.view} on={props.on} placeholder="0" />
        </div>
        {props.view.isShort ? <output className={VP_ORDER.count}>{props.view.words.short}</output> : null}
        <BankField
            row={VP_ORDER.field}
            label={props.view.words.content}
            value={props.view.content}
            onWrite={props.on.writeContent}
        />
        <span className={VP_ORDER.count}>{`${props.view.content.length}/${ROOM}`}</span>
        <span className={VP_ORDER.extra}>
            {EXTRAS.map((name) => (
                <button key={name} type="button" onClick={() => props.on.act("more")}>
                    {props.view.words.own[name]}
                </button>
            ))}
        </span>
    </>
)

/** VPBank's order: the account it leaves, a grey band, the receiver in underlined fields and one full button. */
export const BankVpOrder = (props: BankVpOrderProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={VP_ORDER.page}>
                <b className={VP_ORDER.label}>{view.words.account}</b>
                <button type="button" className={VP_ORDER.source} onClick={() => on.act("more")}>
                    <PhoneGlyph name="bank/card" />
                    <span>
                        <b>{view.balance}</b>
                        <small>{`${view.words.own.accountKind ?? ""} | ${view.ownNumber}`}</small>
                    </span>
                    <PhoneGlyph name="bank/caret" />
                </button>
                <span className={VP_ORDER.band} aria-hidden="true" />
                <Receiver view={view} on={on} />
                <Deal view={view} on={on} />
            </div>
            <button type="button" className={VP_ORDER.next} disabled={!view.isReady} onClick={on.review}>
                {view.words.next}
            </button>
        </Fragment>
    )
}
