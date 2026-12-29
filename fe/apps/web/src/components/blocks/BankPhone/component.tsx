import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneButton } from "@/components/composites/PhoneButton"
import { IosPhone } from "@/components/frames/IosPhone"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { PhoneScreen } from "@/modules/types"
import { BANK_PHONE } from "./classNames"
import "./bank-phone.fragment.css"

/** A bank account a transfer can go to. */
export interface BankPayee {
    readonly id: string
    readonly holder: string
    readonly bank: string
    readonly number: string
    readonly initials: string
}

/** The fixed words of the bank app. */
export interface BankWords {
    readonly name: string
    readonly back: string
    readonly hello: string
    readonly transfer: string
    readonly scan: string
    readonly saved: string
    readonly scanHint: string
    readonly useCode: string
    readonly to: string
    readonly holder: string
    readonly bank: string
    readonly number: string
    readonly amount: string
    readonly content: string
    readonly next: string
    readonly confirmTitle: string
    readonly confirm: string
    readonly receipt: string
    readonly success: string
    readonly reference: string
    readonly time: string
    readonly done: string
    readonly loading: string
}

/** What one transfer says once it is done. */
export interface BankReceipt {
    readonly amount: string
    readonly content: string
    readonly reference: string
    readonly time: string
}

/** What the bank app shows. */
export interface BankPhoneView {
    readonly words: BankWords
    readonly screen: PhoneScreen
    /** The name on the bar of the screen. */
    readonly title: string
    readonly stage: "loading" | "home" | "scan" | "form" | "confirm" | "receipt"
    /** The name of the played person; empty when nobody is played. */
    readonly person: string
    readonly payees: ReadonlyArray<BankPayee>
    readonly payee: BankPayee | undefined
    /** The amount as typed, digits only. */
    readonly amount: string
    /** The amount written out as money. */
    readonly money: string
    readonly content: string
    readonly receipt: BankReceipt | undefined
    readonly isReady: boolean
    readonly isPending: boolean
}

/** What the bank app reports. */
export interface BankPhoneActions {
    readonly back: () => void
    readonly transfer: () => void
    readonly openScan: () => void
    readonly useScanned: () => void
    readonly choose: (id: string) => void
    readonly writeAmount: (typed: string) => void
    readonly writeContent: (typed: string) => void
    readonly review: () => void
    readonly send: () => void
    readonly finish: () => void
}

/** Props for {@link BankPhoneBase}. */
export type BankPhoneBaseProps = { readonly props: BankPhoneView; readonly on: BankPhoneActions }

/** The bar of a screen, with its name. */
type HeaderProps = BankPhoneBaseProps & { readonly title: string }

const Header = ({ props, on, title }: HeaderProps): ReactElement => (
    <header className={BANK_PHONE.header}>
        {props.stage === "home" || props.stage === "loading" ? null : (
            <PhoneButton glyph="bank/back" label={props.words.back} onPress={on.back} />
        )}
        <h2 className={BANK_PHONE.title}>{title}</h2>
    </header>
)

/** The one button of a screen. */
type MainProps = { readonly label: string; readonly onPress: () => void; readonly isOff?: boolean }

const Main = (props: MainProps): ReactElement => (
    <button type="button" className={BANK_PHONE.main} disabled={props.isOff} onClick={props.onPress}>
        {props.label}
    </button>
)

/** Who is paid. */
type PayeeProps = { readonly payee: BankPayee }

const Payee = ({ payee }: PayeeProps): ReactElement => (
    <>
        <PhoneFace initials={payee.initials} size={36} />
        <span className={BANK_PHONE.who}>
            {payee.holder}
            <small>
                {payee.bank} · {payee.number}
            </small>
        </span>
    </>
)

/** A name and its value on one line. */
type PairProps = { readonly name: string; readonly value: string }

const Pair = (props: PairProps): ReactElement => (
    <div className={BANK_PHONE.pair}>
        <dt>{props.name}</dt>
        <dd>{props.value}</dd>
    </div>
)

const Home = ({ props, on }: BankPhoneBaseProps): ReactElement => (
    <>
        <div className={BANK_PHONE.card}>
            <span className={BANK_PHONE.muted}>{props.words.hello}</span>
            <strong>{props.person}</strong>
        </div>
        <div className={BANK_PHONE.acts}>
            <button type="button" className={BANK_PHONE.act} onClick={on.transfer}>
                <PhoneGlyph name="bank/send" />
                {props.words.transfer}
            </button>
            <button type="button" className={BANK_PHONE.act} onClick={on.openScan}>
                <PhoneGlyph name="bank/scan" />
                {props.words.scan}
            </button>
        </div>
        <div className={BANK_PHONE.card}>
            <span className={BANK_PHONE.muted}>{props.words.saved}</span>
            {props.payees.map((payee) => (
                <button key={payee.id} type="button" className={BANK_PHONE.payee} onClick={() => on.choose(payee.id)}>
                    <Payee payee={payee} />
                </button>
            ))}
        </div>
    </>
)

/** A pattern drawn to look like a payment code; it encodes nothing. */
const Code = (): ReactElement => (
    <svg className={BANK_PHONE.code} viewBox="0 0 21 21" aria-hidden="true" focusable="false">
        {Array.from({ length: 441 }, (_, cell) => [cell % 21, Math.floor(cell / 21)] as const)
            .filter(([x, y]) => (x * 7 + y * 13 + x * y) % 5 < 2 && !((x < 8 || x > 12) && y < 8) && !(x < 8 && y > 12))
            .map(([x, y]) => (
                <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />
            ))}
        {[
            [0, 0],
            [14, 0],
            [0, 14],
        ].map(([x = 0, y = 0]) => (
            <g key={`${x}-${y}`}>
                <path d={`M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5z`} fillRule="evenodd" />
                <rect x={x + 2} y={y + 2} width="3" height="3" />
            </g>
        ))}
    </svg>
)

const Scan = ({ props, on }: BankPhoneBaseProps): ReactElement => (
    <>
        <div className={BANK_PHONE.card}>
            <Code />
            <span className={BANK_PHONE.muted}>{props.words.scanHint}</span>
            {props.payee === undefined ? null : (
                <div className={BANK_PHONE.payee}>
                    <Payee payee={props.payee} />
                </div>
            )}
        </div>
        <Main label={props.words.useCode} onPress={on.useScanned} />
    </>
)

const Form = ({ props, on }: BankPhoneBaseProps): ReactElement => (
    <>
        <div className={BANK_PHONE.card}>
            <span className={BANK_PHONE.muted}>{props.words.to}</span>
            {props.payees.map((payee) => (
                <button
                    key={payee.id}
                    type="button"
                    className={BANK_PHONE.payee}
                    aria-pressed={payee.id === props.payee?.id}
                    onClick={() => on.choose(payee.id)}
                >
                    <Payee payee={payee} />
                </button>
            ))}
            <label className={BANK_PHONE.field}>
                {props.words.amount}
                <input
                    inputMode="numeric"
                    autoComplete="off"
                    value={props.amount}
                    onChange={(event) => on.writeAmount(event.target.value)}
                />
            </label>
            {props.amount === "" ? null : <span className={BANK_PHONE.muted}>{props.money}</span>}
            <label className={BANK_PHONE.field}>
                {props.words.content}
                <input
                    autoComplete="off"
                    maxLength={200}
                    value={props.content}
                    onChange={(event) => on.writeContent(event.target.value)}
                />
            </label>
        </div>
        <Main label={props.words.next} isOff={!props.isReady} onPress={on.review} />
    </>
)

const Confirm = ({ props, on }: BankPhoneBaseProps): ReactElement => (
    <>
        <div className={BANK_PHONE.card}>
            <span className={BANK_PHONE.amount}>{props.money}</span>
            <dl>
                <Pair name={props.words.holder} value={props.payee?.holder ?? ""} />
                <Pair name={props.words.bank} value={props.payee?.bank ?? ""} />
                <Pair name={props.words.number} value={props.payee?.number ?? ""} />
                <Pair name={props.words.content} value={props.content} />
            </dl>
        </div>
        <Main label={props.words.confirm} isOff={props.isPending} onPress={on.send} />
    </>
)

const Receipt = ({ props, on }: BankPhoneBaseProps): ReactElement => (
    <>
        <output className={BANK_PHONE.card}>
            <span className={BANK_PHONE.done}>
                <PhoneGlyph name="bank/check" />
            </span>
            <strong>{props.words.success}</strong>
            <span className={BANK_PHONE.amount}>{props.receipt?.amount}</span>
            <dl>
                <Pair name={props.words.holder} value={props.payee?.holder ?? ""} />
                <Pair name={props.words.number} value={props.payee?.number ?? ""} />
                <Pair name={props.words.content} value={props.receipt?.content ?? ""} />
                <Pair name={props.words.reference} value={props.receipt?.reference ?? ""} />
                <Pair name={props.words.time} value={props.receipt?.time ?? ""} />
            </dl>
        </output>
        <Main label={props.words.done} onPress={on.finish} />
    </>
)

const Screen = ({ props, on }: BankPhoneBaseProps): ReactElement => {
    if (props.stage === "loading") return <output className={BANK_PHONE.card}>{props.words.loading}</output>
    if (props.stage === "home") return <Home props={props} on={on} />
    if (props.stage === "scan") return <Scan props={props} on={on} />
    if (props.stage === "form") return <Form props={props} on={on} />
    if (props.stage === "confirm") return <Confirm props={props} on={on} />
    return <Receipt props={props} on={on} />
}

const BankPhoneFace = ({ props, on }: BankPhoneBaseProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <IosPhone screen={props.screen} tone="light">
            <div className={BANK_PHONE.root}>
                <Header props={props} on={on} title={props.title} />
                <div className={BANK_PHONE.body}>
                    <Screen props={props} on={on} />
                </div>
            </div>
        </IosPhone>
    </Fragment>
)

/** Draws an invented bank app, of no real bank, as the customer who pays a shop sees it. */
export const BankPhoneBase = (props: BankPhoneBaseProps): ReactElement => <BankPhoneFace {...props} />
