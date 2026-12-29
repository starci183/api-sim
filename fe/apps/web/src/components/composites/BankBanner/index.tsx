import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankInput } from "@/components/leaves/BankInput"
import { BankLogo } from "@/components/leaves/BankLogo"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_BANNER } from "./classNames"

/** What the order is drawn from. */
type BankBannerProps = { readonly view: BankView; readonly on: BankActions }

/** What the head is drawn from. */
type ViewProps = { readonly view: BankView }

/** The quick amounts under the way on: what they say and what they type. */
const QUICK = [
    ["200.000", "200000"],
    ["500.000", "500000"],
    ["1.000.000", "1000000"],
] as const

/** The receiving bank on a card of its own colours, joined to the number the money goes to. */
const Head = (props: ViewProps): ReactElement => (
    <div className={BANK_BANNER.head} data-to={props.view.picked?.code}>
        <span className={BANK_BANNER.logo} aria-hidden="true">
            <BankLogo
                logo={props.view.picked?.logo ?? null}
                statics={props.view.statics}
                part="mark"
                height={24}
                isBoxed
            />
        </span>
        <span>
            <b>{props.view.picked?.short}</b>
            <small>{props.view.picked?.full}</small>
        </span>
    </div>
)

/** The order as a bank entered by hand has it: the receiver, the amount, the message and the quick amounts. */
export const BankBanner = (props: BankBannerProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <div className={BANK_BANNER.fields}>
            <Head view={props.view} />
            <BankInput
                look="number"
                name={`${props.view.words.accountOrCard} *`}
                keys="numeric"
                value={props.view.typed}
                onWrite={props.on.writeNumber}
            />
            {props.view.payee === undefined ? null : (
                <>
                    <div className={BANK_BANNER.locked}>
                        <small>{props.view.words.receiverName}</small>
                        <b>{props.view.payee.holder}</b>
                    </div>
                    <button
                        type="button"
                        className={BANK_BANNER.switch}
                        role="switch"
                        aria-checked={props.view.isSaved}
                        onClick={props.on.toggleSaved}
                    >
                        {props.view.words.saveReceiver}
                        <span aria-hidden="true" />
                    </button>
                </>
            )}
            <BankInput
                look="sum"
                name={`${props.view.words.amountSend} *`}
                keys="none"
                value={props.view.amount}
                unit={props.view.unit}
                onWrite={props.on.writeAmount}
                onReach={() => props.on.showPad(true)}
            />
            {props.view.isShort ? <output>{props.view.words.short}</output> : null}
            <BankInput
                look="words"
                name={`${props.view.words.content} (${props.view.content.length}/70)`}
                keys="text"
                maxLength={70}
                value={props.view.content}
                onWrite={props.on.writeContent}
            />
            <p className={BANK_BANNER.note}>
                {props.view.words.collectNote}
                <button type="button" onClick={() => props.on.act("more")}>
                    {props.view.words.limit}
                </button>
            </p>
        </div>
        <div className={BANK_BANNER.foot}>
            <button type="button" className={BANK_BANNER.go} disabled={!props.view.isReady} onClick={props.on.review}>
                {props.view.words.next}
            </button>
            <span className={BANK_BANNER.chips}>
                {QUICK.map(([label, typed]) => (
                    <button
                        key={typed}
                        type="button"
                        className={BANK_BANNER.chip}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => props.on.writeAmount(typed)}
                    >
                        {label}
                    </button>
                ))}
            </span>
        </div>
    </Fragment>
)
