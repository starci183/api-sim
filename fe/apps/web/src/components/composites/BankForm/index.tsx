import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import type { BankActions, BankFormPart, BankView } from "@/modules/types"
import { BANK_FORM } from "./classNames"

/** What the order is drawn from. */
type BankFormProps = { readonly view: BankView; readonly on: BankActions }

/** What a part that only shows something is drawn from. */
type ViewProps = { readonly view: BankView }

/** Which part of the order, and what it is drawn from. */
type PartProps = BankFormProps & { readonly part: BankFormPart }

/** A field the person cannot write in. */
type ShownProps = { readonly name: string; readonly value: string; readonly isLocked?: boolean }

const Shown = (props: ShownProps): ReactElement => (
    <div className={BANK_FORM.field} data-locked={props.isLocked}>
        {props.name}
        <b>{props.value}</b>
    </div>
)

/** A head over some fields, with the link the bank puts beside it. */
type HeadingProps = { readonly name: string; readonly link: string; readonly onPress: () => void }

const Heading = (props: HeadingProps): ReactElement => (
    <span className={BANK_FORM.heading}>
        <b>{props.name}</b>
        <button type="button" onClick={props.onPress}>
            {props.link}
        </button>
    </span>
)

/** The amount as typed, and in words where the bank writes them. */
const Amount = (props: BankFormProps): ReactElement => (
    <>
        <label className={BANK_FORM.field}>
            {props.view.words.amount}
            <span>
                <input
                    inputMode="numeric"
                    autoComplete="off"
                    value={props.view.amount}
                    onChange={(event) => props.on.writeAmount(event.target.value)}
                />
                <small>{props.view.unit}</small>
            </span>
            {props.view.spelled === "" ? null : <em className={BANK_FORM.spelled}>{props.view.spelled}</em>}
        </label>
        {props.view.isShort ? <output className={BANK_FORM.note}>{props.view.words.short}</output> : null}
    </>
)

/** The words that go with the money. */
const Content = (props: BankFormProps): ReactElement => {
    const isMessage = props.view.theme.words === "message"
    return (
        <label className={BANK_FORM.field}>
            {isMessage ? `${props.view.words.content} (${props.view.content.length}/70)` : props.view.words.content}
            <input
                autoComplete="off"
                maxLength={isMessage ? 70 : 200}
                value={props.view.content}
                onChange={(event) => props.on.writeContent(event.target.value)}
            />
        </label>
    )
}

/** Who is paid, on one card of their own. */
const Receiver = (props: ViewProps): ReactElement => (
    <div className={BANK_FORM.receiver}>
        <BankLogo
            logo={props.view.payee?.logo ?? null}
            statics={props.view.statics}
            part="list"
            height={20}
            place={BANK_FORM.face}
        />
        <span>
            <b>{props.view.payee?.holder}</b>
            <small>
                {props.view.payee?.bank} · {props.view.payee?.number}
            </small>
        </span>
    </div>
)

/** The shop's accounts, where it has more than one. */
const Payees = (props: BankFormProps): ReactNode =>
    (props.view.payees.length < 2 ? [] : props.view.payees).map((payee) => (
        <button
            key={payee.id}
            type="button"
            className={BANK_FORM.payee}
            aria-pressed={payee.id === props.view.payee?.id}
            onClick={() => props.on.choose(payee.id)}
        >
            {payee.bank} · {payee.number}
        </button>
    ))

/** Two quick ways to fill the order. */
const Chips = (props: BankFormProps): ReactElement => (
    <span className={BANK_FORM.chips}>
        <button type="button" className={BANK_FORM.chip} onClick={props.on.pasteContent}>
            {props.view.words.pasteWords}
        </button>
        <button type="button" className={BANK_FORM.chip} onClick={() => props.on.act("scan")}>
            {props.view.words.pickImage}
        </button>
    </span>
)

/** One part of the order. */
const Part = (props: PartProps): ReactNode => {
    const { view, on, part } = props
    if (part === "source")
        return <Shown name={view.words.sourceAccount} value={`${view.ownNumber} · ${view.balance}`} />
    if (part === "receiverTitle")
        return <Heading name={view.words.receiverTitle} link={view.words.templates} onPress={() => on.act("more")} />
    if (part === "dealTitle")
        return <Heading name={view.words.dealTitle} link={view.words.limit} onPress={() => on.act("more")} />
    if (part === "payees") return <Payees view={view} on={on} />
    if (part === "receiverCard") return <Receiver view={view} />
    if (part === "bank") return <Shown name={view.words.toBank} value={view.payee?.bank ?? ""} />
    if (part === "number") return <Shown name={view.words.number} value={view.payee?.number ?? ""} />
    if (part === "holder") return <Shown name={view.words.holder} value={view.payee?.holder ?? ""} isLocked />
    if (part === "amount") return <Amount view={view} on={on} />
    if (part === "content") return <Content view={view} on={on} />
    if (part === "chips") return <Chips view={view} on={on} />
    if (part === "limit")
        return (
            <button type="button" className={BANK_FORM.chip} onClick={() => on.act("more")}>
                {view.words.limit}
            </button>
        )
    return (
        <button
            type="button"
            className={BANK_FORM.switch}
            role="switch"
            aria-checked={view.isSaved}
            onClick={on.toggleSaved}
        >
            {view.words.saveReceiver}
            <span aria-hidden="true" />
        </button>
    )
}

/** The order: the parts of the bank's own form, in its order, and the way on. */
export const BankForm = (props: BankFormProps): ReactElement => (
    <Fragment reason="external: a bank app">
        {props.view.theme.form.map((part) => (
            <Part key={part} view={props.view} on={props.on} part={part} />
        ))}
        <button type="button" className={BANK_FORM.main} disabled={!props.view.isReady} onClick={props.on.review}>
            {props.view.words.next}
        </button>
    </Fragment>
)
