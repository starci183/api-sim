import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneButton } from "@/components/composites/PhoneButton"
import { IosPhone } from "@/components/frames/IosPhone"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import type { PhoneScreen } from "@/modules/types"
import { SEPAY_LIST } from "./classNames"
import "./sepay-list-phone.fragment.css"

/** One transfer of the list. */
export interface SepayRow {
    readonly id: number
    /** It came while the screen was open, so it moves in once. */
    readonly isNew: boolean
    /** Bank, account number and holder on one line. */
    readonly account: string
    readonly initials: string
    /** The amount with its sign. */
    readonly amount: string
    readonly isOut: boolean
    readonly content: string
    readonly ago: string
    readonly when: string
    readonly reference: string
    readonly balance: string
}

/** The fixed words of the list. */
export interface SepayListWords {
    readonly name: string
    readonly back: string
    readonly title: string
    readonly difference: string
    readonly count: string
    readonly empty: string
    readonly detail: string
    readonly account: string
    readonly content: string
    readonly time: string
    readonly reference: string
    readonly balance: string
    readonly loading: string
}

/** What the list shows. */
export interface SepayListView {
    readonly words: SepayListWords
    readonly screen: PhoneScreen
    readonly isLoading: boolean
    readonly moneyIn: string
    readonly moneyOut: string
    readonly difference: string
    readonly rows: ReadonlyArray<SepayRow>
    /** The transfer that is open, if one is. */
    readonly open: SepayRow | undefined
}

/** What the list reports. */
export interface SepayListActions {
    readonly open: (id: number) => void
    readonly close: () => void
    readonly settle: (id: number) => void
}

/** Props for {@link SepayListPhoneBase}. */
export type SepayListPhoneBaseProps = { readonly props: SepayListView; readonly on: SepayListActions }

const List = ({ props, on }: SepayListPhoneBaseProps): ReactElement => (
    <>
        <h2 className={SEPAY_LIST.title}>{props.words.title}</h2>
        <p className={SEPAY_LIST.sums}>
            <span className={SEPAY_LIST.moneyIn}>{props.moneyIn}</span>
            <span className={SEPAY_LIST.moneyOut}>{props.moneyOut}</span>
        </p>
        <p>
            {props.words.difference} <span className={SEPAY_LIST.moneyIn}>{props.difference}</span>
        </p>
        <p className={SEPAY_LIST.count}>{props.words.count}</p>
        {props.rows.length === 0 ? (
            <p>{props.words.empty}</p>
        ) : (
            <ul className={SEPAY_LIST.list}>
                {props.rows.map((row) => (
                    <li
                        key={row.id}
                        className={row.isNew ? SEPAY_LIST.arrived : undefined}
                        onAnimationEnd={() => on.settle(row.id)}
                    >
                        <button type="button" className={SEPAY_LIST.row} onClick={() => on.open(row.id)}>
                            <span className={SEPAY_LIST.line}>
                                <PhoneFace initials={row.initials} size={22} />
                                <span className={SEPAY_LIST.cut}>{row.account}</span>
                                <span className={row.isOut ? SEPAY_LIST.moneyOut : SEPAY_LIST.moneyIn}>
                                    {row.amount}
                                </span>
                            </span>
                            <span className={SEPAY_LIST.line}>
                                <span className={SEPAY_LIST.cut}>{row.content}</span>
                                <span>{row.ago}</span>
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
        )}
    </>
)

/** The open transfer. */
type DetailProps = { readonly props: SepayListView; readonly row: SepayRow }

const Detail = ({ props, row }: DetailProps): ReactElement => (
    <>
        <h2 className={SEPAY_LIST.title}>{props.words.detail}</h2>
        <p className={SEPAY_LIST.sums}>
            <span className={row.isOut ? SEPAY_LIST.moneyOut : SEPAY_LIST.moneyIn}>{row.amount}</span>
        </p>
        <dl className={SEPAY_LIST.detail}>
            <dt>{props.words.account}</dt>
            <dd>{row.account}</dd>
            <dt>{props.words.content}</dt>
            <dd>{row.content}</dd>
            <dt>{props.words.time}</dt>
            <dd>{row.when}</dd>
            <dt>{props.words.reference}</dt>
            <dd>{row.reference}</dd>
            <dt>{props.words.balance}</dt>
            <dd>{row.balance}</dd>
        </dl>
    </>
)

const Screen = ({ props, on }: SepayListPhoneBaseProps): ReactElement => {
    if (props.isLoading) return <output>{props.words.loading}</output>
    if (props.open === undefined) return <List props={props} on={on} />
    return <Detail props={props} row={props.open} />
}

const SepayListPhoneFace = ({ props, on }: SepayListPhoneBaseProps): ReactElement => (
    <Fragment reason="external: SePay">
        <IosPhone screen={props.screen} tone="light" ink="dark">
            <div className={SEPAY_LIST.root}>
                <header className={SEPAY_LIST.header}>
                    {props.open === undefined ? null : (
                        <PhoneButton glyph="bank/back" label={props.words.back} onPress={on.close} />
                    )}
                    {props.words.name}
                </header>
                <div className={SEPAY_LIST.body}>
                    <Screen props={props} on={on} />
                </div>
            </div>
        </IosPhone>
    </Fragment>
)

/** Draws the list of transfers of SePay on a phone, as the shop sees it. */
export const SepayListPhoneBase = (props: SepayListPhoneBaseProps): ReactElement => <SepayListPhoneFace {...props} />
