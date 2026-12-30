import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { BankSum } from "@/components/leaves/BankSum"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { BIDV_ORDER } from "./classNames"

/** What the order is drawn from. */
type BankBidvOrderProps = { readonly view: BankView; readonly on: BankActions }

/** What a part that only shows something is drawn from. */
type ViewProps = { readonly view: BankView }

/** The person's own account on dark green, with the round double caret that joins it to the receiver. */
const Source = (props: ViewProps): ReactElement => (
    <div className={BIDV_ORDER.source}>
        <span className={BIDV_ORDER.face} aria-hidden="true">
            <PhoneGlyph name="bank/user" />
        </span>
        <span>
            <span>{`${props.view.words.own.sourceShort} ${props.view.ownNumber}`}</span>
            <span>{`${props.view.words.own.balanceShort} ${props.view.balance}`}</span>
        </span>
        <PhoneGlyph name="bank/caret" />
        <span className={BIDV_ORDER.join} aria-hidden="true">
            <PhoneGlyph name="bank/joined" />
        </span>
    </div>
)

/** The receiver: the bank from the sheet, then the number, then the name once they name an account. */
const Receiver = (props: BankBidvOrderProps): ReactElement => {
    const { view, on } = props
    return (
        <div className={BIDV_ORDER.receiver}>
            <button type="button" className={BIDV_ORDER.pick} onClick={() => on.openSheet("banks")}>
                {view.picked?.logo == null ? (
                    <PhoneGlyph name="bank/bank" />
                ) : (
                    <BankLogo logo={view.picked.logo} statics={view.statics} part="list" height={20} />
                )}
                <span>
                    {view.payee === undefined ? null : <b>{view.payee.holder}</b>}
                    <span>{view.picked?.short ?? view.words.own.bankHint}</span>
                </span>
                <PhoneGlyph name="bank/caret" />
            </button>
            <label className={BIDV_ORDER.number}>
                <input
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder={view.words.own.numberHint}
                    value={view.typed}
                    onChange={(event) => on.writeNumber(event.target.value)}
                />
                <button type="button" aria-label={view.words.contacts} onClick={() => on.openSheet("contacts")}>
                    <PhoneGlyph name="bank/book" />
                </button>
            </label>
        </div>
    )
}

/** The amount card with its limit link, the amount in words, and the card of the transfer text with its count. */
const Deal = (props: BankBidvOrderProps): ReactElement => (
    <>
        <div className={BIDV_ORDER.amount}>
            <span>
                {props.view.words.own.amountName}
                <button type="button" onClick={() => props.on.act("more")}>
                    <PhoneGlyph name="bank/info" />
                    {props.view.words.limit}
                </button>
            </span>
            <BankSum view={props.view} on={props.on} placeholder="0" />
            {props.view.spelled === "" ? null : <em>{props.view.spelled}</em>}
            {props.view.isShort ? <output>{props.view.words.short}</output> : null}
        </div>
        <label className={BIDV_ORDER.words}>
            <span>
                {props.view.words.content}
                <span>{`${props.view.content.length}/150`}</span>
            </span>
            <input
                autoComplete="off"
                maxLength={150}
                value={props.view.content}
                onChange={(event) => props.on.writeContent(event.target.value)}
            />
        </label>
    </>
)

/** BIDV's order: the source card, the receiver, the amount, the text, the categories and the way on. */
export const BankBidvOrder = (props: BankBidvOrderProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <div className={BIDV_ORDER.scroll}>
            <Source view={props.view} />
            <Receiver view={props.view} on={props.on} />
            <Deal view={props.view} on={props.on} />
            <div className={BIDV_ORDER.categories}>
                <span>{props.view.words.own.categoryName}</span>
                <span className={BIDV_ORDER.chips}>
                    {(["food", "snack", "clothes", "other"] as const).map((key) => (
                        <button
                            key={key}
                            type="button"
                            className={BIDV_ORDER.chip}
                            onClick={() => props.on.act("more")}
                        >
                            <PhoneGlyph name="bank/dot" />
                            {props.view.words.own[`category_${key}`]}
                        </button>
                    ))}
                </span>
            </div>
        </div>
        {props.view.isPadUp ? null : (
            <button type="button" className={BIDV_ORDER.next} disabled={!props.view.isReady} onClick={props.on.review}>
                {props.view.words.next}
            </button>
        )}
    </Fragment>
)
