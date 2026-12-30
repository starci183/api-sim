import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankFormPart, BankView } from "@/modules/types"
import { BANK_PICK } from "./classNames"
type BankPickFormProps = { readonly view: BankView; readonly on: BankActions }
type ViewProps = { readonly view: BankView }
type PartProps = BankPickFormProps & { readonly part: BankFormPart }
const Source = (props: ViewProps): ReactElement => (
    <div className={BANK_PICK.source}>
        <span>
            {props.view.words.sourceAccount} <b>{props.view.ownNumber}</b>
        </span>
        <span>{props.view.words.sourceBalance}</span>
        <strong>{props.view.isBalanceShown ? props.view.balance : "******"}</strong>
        <PhoneGlyph name="bank/caret" />
    </div>
)
type HeadingProps = { readonly name: string; readonly link: string; readonly onPress: () => void }

const Heading = (props: HeadingProps): ReactElement => (
    <span className={BANK_PICK.heading}>
        <b>{props.name}</b>
        <button type="button" onClick={props.onPress}>
            <PhoneGlyph name="bank/info" />
            {props.link}
        </button>
    </span>
)

/** The receiver's bank, picked from the sheet. */
const BankField = (props: BankPickFormProps): ReactElement => (
    <button type="button" className={BANK_PICK.field} onClick={() => props.on.openSheet("banks")}>
        {props.view.picked?.logo == null ? null : (
            <BankLogo logo={props.view.picked.logo} statics={props.view.statics} part="list" height={24} />
        )}
        <span>
            <small>{props.view.words.toBank}</small>
            {props.view.picked === undefined ? (
                <span className={BANK_PICK.hint}>{props.view.words.chooseBank}</span>
            ) : (
                <b>{`${props.view.picked.short} - ${props.view.picked.full}`}</b>
            )}
        </span>
        <PhoneGlyph name="bank/caret" />
    </button>
)

// The receiver's account number, typed or taken from the list.
const AccountField = (props: BankPickFormProps): ReactElement => (
    <div className={BANK_PICK.field}>
        <label>
            <small>{props.view.words.receiverAccount}</small>
            <input
                inputMode="numeric"
                autoComplete="off"
                placeholder={props.view.words.chooseAccount}
                value={props.view.typed}
                onChange={(event) => props.on.writeNumber(event.target.value)}
            />
        </label>
        <button type="button" aria-label={props.view.words.contacts} onClick={() => props.on.openSheet("contacts")}>
            <PhoneGlyph name="bank/book" />
        </button>
    </div>
)

const Amount = (props: BankPickFormProps): ReactElement => (
    <>
        <div
            className={BANK_PICK.amount}
            data-focus={props.view.isPadUp}
            // the pad takes the foot of the screen, so the field moves up into what is left
            ref={(node) => (props.view.isPadUp ? node?.scrollIntoView({ block: "nearest" }) : undefined)}
        >
            <label>
                <small>{props.view.words.amount}</small>
                <input
                    inputMode="none"
                    autoComplete="off"
                    placeholder={props.view.words.enterAmount}
                    value={props.view.amount}
                    onFocus={() => props.on.showPad(true)}
                    onClick={() => props.on.showPad(true)}
                    onChange={(event) => props.on.writeAmount(event.target.value)}
                />
            </label>
            {props.view.isPadUp && props.view.amount !== "" ? (
                <button
                    type="button"
                    className={BANK_PICK.clear}
                    aria-label={props.view.words.close}
                    onClick={props.on.clearAmount}
                >
                    <PhoneGlyph name="bank/close" />
                </button>
            ) : null}
            <span className={BANK_PICK.unit}>{props.view.unit}</span>
        </div>
        {props.view.isShort ? <output>{props.view.words.short}</output> : null}
    </>
)

/** One part of the order. */
const Part = (props: PartProps): ReactElement | null => {
    const { view, on, part } = props
    if (part === "sourceCard") return <Source view={view} />
    if (part === "receiverTitle")
        return <Heading name={view.words.receiverTitle} link={view.words.templates} onPress={() => on.act("more")} />
    if (part === "dealTitle")
        return <Heading name={view.words.dealTitle} link={view.words.limit} onPress={() => on.act("more")} />
    if (part === "bankPick") return <BankField view={view} on={on} />
    if (part === "account") return <AccountField view={view} on={on} />
    if (part === "amount") return <Amount view={view} on={on} />
    if (part === "content")
        return (
            <label className={BANK_PICK.field}>
                <span>
                    <small>{view.words.content}</small>
                    <input
                        autoComplete="off"
                        value={view.content}
                        onChange={(event) => on.writeContent(event.target.value)}
                    />
                </span>
            </label>
        )
    if (part === "category")
        return (
            <button type="button" className={BANK_PICK.field} onClick={() => on.act("more")}>
                <span>
                    <small>{view.words.category}</small>
                    <span className={BANK_PICK.hint}>{view.words.categoryHint}</span>
                </span>
                <PhoneGlyph name="bank/caret" />
            </button>
        )
    if (view.payee === undefined) return null
    if (part === "name")
        return (
            <div className={BANK_PICK.locked}>
                <small>{view.words.holder}</small>
                <b>{view.payee.holder}</b>
            </div>
        )
    return (
        <>
            <button
                type="button"
                className={BANK_PICK.switch}
                role="switch"
                aria-checked={view.isSaved}
                onClick={on.toggleSaved}
            >
                {view.words.saveReceiver}
                <span aria-hidden="true" />
            </button>
            {view.isSaved ? (
                <div className={BANK_PICK.locked}>
                    <small>{view.words.nickname}</small>
                    <b>{view.payee.holder}</b>
                </div>
            ) : null}
        </>
    )
}

/** The order the bank asks for, empty until filled, with the way on fixed at its foot. */
export const BankPickForm = (props: BankPickFormProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <div className={BANK_PICK.fields}>
            {props.view.theme.form.map((part) => (
                <Part key={part} view={props.view} on={props.on} part={part} />
            ))}
        </div>
        {props.view.isPadUp ? null : (
            <div className={BANK_PICK.dock}>
                <button
                    type="button"
                    className={BANK_PICK.call}
                    aria-label={props.view.words.call}
                    onClick={() => props.on.act("more")}
                >
                    <PhoneGlyph name="bank/phone" />
                </button>
                <button
                    type="button"
                    className={BANK_PICK.next}
                    disabled={!props.view.isReady}
                    onClick={props.on.review}
                >
                    {props.view.words.next}
                </button>
            </div>
        )}
    </Fragment>
)
