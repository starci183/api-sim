import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { BankPicked } from "@/components/leaves/BankPicked"
import { BankSum } from "@/components/leaves/BankSum"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { TC_ORDER } from "./classNames"

/** What the sentence is drawn from. */
type BankTcOrderProps = { readonly view: BankView; readonly on: BankActions }

/** The words a tap writes as the message. */
const CHIPS = ["chip_goods", "chip_food", "chip_school", "chip_pay"] as const

/** Who the money goes to: the bank asked for, the number typed in blue and the name once found. */
const Who = (props: BankTcOrderProps): ReactElement => {
    const { view, on } = props
    const logo = view.picked?.logo ?? null
    const mark = <BankLogo logo={logo} statics={view.statics} part="list" height={22} place={TC_ORDER.logo} />
    return (
        <>
            <span className={TC_ORDER.fixed}>{view.words.own.sayTo}</span>
            <BankPicked
                row={TC_ORDER.bank}
                isAsking={view.picked === undefined}
                mark={mark}
                label={view.picked?.short ?? view.words.own.askBank}
                tail={<PhoneGlyph name="bank/search" />}
                onPress={() => on.openSheet("banks")}
            />
            <input
                className={TC_ORDER.number}
                inputMode="numeric"
                autoComplete="off"
                aria-label={view.words.number}
                placeholder={view.words.own.askNumber}
                value={view.typed}
                onChange={(event) => on.writeNumber(event.target.value)}
            />
            {view.payee === undefined ? null : (
                <>
                    <span className={TC_ORDER.name}>
                        {view.payee.holder}
                        <PhoneGlyph name="bank/check" />
                    </span>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={view.isSaved}
                        className={TC_ORDER.save}
                        onClick={on.toggleSaved}
                    >
                        {view.words.own.save}
                        <span className={TC_ORDER.switch} aria-hidden="true" />
                    </button>
                </>
            )}
        </>
    )
}

/** How much, with which words and when. */
const What = (props: BankTcOrderProps): ReactElement => {
    const { view, on } = props
    return (
        <>
            <div className={TC_ORDER.sum}>
                <BankSum view={view} on={on} placeholder="0" />
            </div>
            {view.isShort ? <output className={TC_ORDER.error}>{view.words.short}</output> : null}
            <span className={TC_ORDER.fixed}>{view.words.own.sayWords}</span>
            <input
                className={TC_ORDER.words}
                autoComplete="off"
                aria-label={view.words.content}
                value={view.content}
                onChange={(event) => on.writeContent(event.target.value)}
            />
            <span className={TC_ORDER.chips}>
                {CHIPS.map((name) => (
                    <button key={name} type="button" onClick={() => on.writeContent(view.words.own[name] ?? "")}>
                        {view.words.own[name]}
                    </button>
                ))}
            </span>
            <span className={TC_ORDER.when}>
                {`${view.words.own.sayWhen ?? ""} `}
                <b>{view.words.own.atOnce}</b>
            </span>
            <button
                type="button"
                role="switch"
                aria-checked={false}
                className={TC_ORDER.save}
                onClick={() => on.act("more")}
            >
                {view.words.own.repeat}
                <span className={TC_ORDER.switch} aria-hidden="true" />
            </button>
        </>
    )
}

/** Techcombank's order: one sentence being filled in, and a black button under it. */
export const BankTcOrder = (props: BankTcOrderProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={TC_ORDER.page}>
                <Who view={view} on={on} />
                <What view={view} on={on} />
            </div>
            {view.isPadUp ? (
                <div className={TC_ORDER.cards}>
                    <span>
                        {`${view.words.own.payAccount ?? ""} (\u00b7\u00b7${view.ownNumber.slice(-4)})`}
                        <b>{view.balance}</b>
                    </span>
                </div>
            ) : (
                <button type="button" className={TC_ORDER.next} disabled={!view.isReady} onClick={on.review}>
                    {view.words.next}
                </button>
            )}
        </Fragment>
    )
}
