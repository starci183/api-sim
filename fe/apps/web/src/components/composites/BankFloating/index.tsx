import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankInput } from "@/components/leaves/BankInput"
import { BankLogo } from "@/components/leaves/BankLogo"
import { PhoneGlyph } from "@/components/leaves/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_FLOATING } from "./classNames"

/** What the order is drawn from. */
type BankFloatingProps = { readonly view: BankView; readonly on: BankActions }

/** The bank that receives and the number, then the name the number answers to and where the money comes from. */
const Ends = (props: BankFloatingProps): ReactElement => (
    <>
        <button type="button" className={BANK_FLOATING.bank} onClick={() => props.on.openSheet("banks")}>
            <span className={BANK_FLOATING.mark} aria-hidden="true">
                <BankLogo
                    logo={props.view.picked?.logo ?? null}
                    statics={props.view.statics}
                    part="mark"
                    height={22}
                    isBoxed
                />
            </span>
            <span className={BANK_FLOATING.names}>
                <small>{props.view.words.receivingBank}</small>
                <b>{props.view.picked?.short ?? props.view.words.chooseBank}</b>
            </span>
            <PhoneGlyph name="bank/caret" />
        </button>
        <BankInput
            look="floating"
            name={props.view.words.numberField}
            keys="numeric"
            value={props.view.typed}
            onWrite={props.on.writeNumber}
        />
        {props.view.payee === undefined ? null : <div className={BANK_FLOATING.holder}>{props.view.payee.holder}</div>}
        <div className={BANK_FLOATING.source}>
            <b>{props.view.words.mainAccount}</b>
            <small>{props.view.ownNumber}</small>
        </div>
        <span className={BANK_FLOATING.available}>{`${props.view.words.available}: ${props.view.balance}`}</span>
    </>
)

/** The order with its floating labels, the quick words under the message and the way on. */
export const BankFloating = (props: BankFloatingProps): ReactElement => {
    const { words } = props.view
    const quick = [words.quickBreakfast, words.quickLunch, words.quickDinner, words.quickCoffee]
    return (
        <Fragment reason="external: a bank app">
            <div className={BANK_FLOATING.fields}>
                <Ends view={props.view} on={props.on} />
                <BankInput
                    look="floating"
                    name={words.amountSend}
                    keys="none"
                    value={props.view.amount}
                    unit={props.view.unit}
                    onWrite={props.on.writeAmount}
                    onReach={() => props.on.showPad(true)}
                />
                {props.view.isShort ? <output>{words.short}</output> : null}
                <BankInput
                    look="floating"
                    name={words.noteField}
                    keys="text"
                    maxLength={100}
                    value={props.view.content}
                    onWrite={props.on.writeContent}
                />
                <span className={BANK_FLOATING.quick}>
                    {quick.map((word) => (
                        <button
                            key={word}
                            type="button"
                            onClick={() => props.on.writeContent(`${props.view.content} ${word}`.trim())}
                        >
                            {word}
                        </button>
                    ))}
                </span>
                <span className={BANK_FLOATING.rule}>
                    {words.noteRule}
                    <span>{`${props.view.content.length}/100`}</span>
                </span>
            </div>
            {props.view.isPadUp ? null : (
                <button
                    type="button"
                    className={BANK_FLOATING.go}
                    disabled={!props.view.isReady}
                    onClick={props.on.review}
                >
                    {words.next}
                </button>
            )}
        </Fragment>
    )
}
