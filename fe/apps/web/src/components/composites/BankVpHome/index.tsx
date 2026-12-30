import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph, type PhoneGlyphName } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { VP_HOME } from "./classNames"

/** What the home is drawn from. */
type BankVpHomeProps = { readonly view: BankView; readonly on: BankActions }

/** The five actions of the white bar. */
const MAIN: ReadonlyArray<readonly [string, PhoneGlyphName]> = [
    ["main_send", "bank/send"],
    ["main_deposit", "bank/save"],
    ["main_card", "bank/card"],
    ["main_loan", "bank/wallet"],
    ["main_gift", "bank/gift"],
]

/** The services under it, four to a row. */
const GRID: ReadonlyArray<readonly [string, PhoneGlyphName]> = [
    ["grid_bill", "bank/bill"],
    ["grid_cert", "bank/chart"],
    ["grid_yield", "bank/star"],
    ["grid_flight", "bank/ticket"],
    ["grid_overdraft", "bank/wallet"],
    ["grid_phone", "bank/phone"],
    ["grid_invite", "bank/joined"],
    ["grid_data", "bank/topup"],
]

/** The places of the bar, the QR button between the second and the third. */
const BAR: ReadonlyArray<readonly [string, PhoneGlyphName]> = [
    ["bar_home", "bank/home"],
    ["bar_account", "bank/wallet"],
    ["bar_news", "bank/bell"],
    ["bar_more", "bank/grid"],
]

/** The green head: the initials and rank, the account with its hidden balance, the search. */
const Head = (props: BankVpHomeProps): ReactElement => {
    const { view, on } = props
    const initials = view.person
        .split(" ")
        .slice(-2)
        .map((word) => word.charAt(0))
        .join("")
    return (
        <span className={VP_HOME.head}>
            <span className={VP_HOME.face}>
                <b aria-hidden="true">{initials}</b>
                <button type="button" className={VP_HOME.rank} onClick={() => on.act("more")}>
                    {view.words.own.rank}
                </button>
            </span>
            <span className={VP_HOME.account}>
                <button type="button" onClick={() => on.act("history")}>
                    {`${view.words.own.mainAccount ?? ""} ${view.ownNumber}`}
                </button>
                <span className={VP_HOME.eye}>
                    <b>{view.isBalanceShown ? view.balance : view.words.own.hidden}</b>
                    <button type="button" aria-label={view.words.showBalance} onClick={on.toggleBalance}>
                        <PhoneGlyph name="bank/eye" />
                    </button>
                </span>
            </span>
            <button
                type="button"
                className={VP_HOME.search}
                aria-label={view.words.own.search}
                onClick={() => on.act("more")}
            >
                <PhoneGlyph name="bank/search" />
            </button>
        </span>
    )
}

/** The white bar at the foot, the green QR button raised in its middle. */
const Bar = (props: BankVpHomeProps): ReactElement => (
    <nav className={VP_HOME.bar}>
        {BAR.map(([name, glyph], place) => (
            <button
                key={name}
                type="button"
                className={VP_HOME.item}
                data-place={place}
                data-active={place === 0}
                onClick={() => props.on.act("more")}
            >
                <PhoneGlyph name={glyph} />
                <span>{props.view.words.own[name]}</span>
            </button>
        ))}
        <button
            type="button"
            className={VP_HOME.qr}
            aria-label={props.view.words.scan}
            onClick={() => props.on.act("scan")}
        >
            <PhoneGlyph name="bank/qr" />
        </button>
    </nav>
)

/** What one action of the white bar is drawn from. */
type ActionProps = { readonly glyph: PhoneGlyphName; readonly label: string | undefined; readonly press: () => void }

const Action = (props: ActionProps): ReactElement => (
    <button type="button" onClick={props.press}>
        <PhoneGlyph name={props.glyph} />
        {props.label}
    </button>
)

/** VPBank's home: the green head, the white bar of actions, the grid of services, a banner and the tab bar. */
export const BankVpHome = (props: BankVpHomeProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={VP_HOME.page}>
                <Head view={view} on={on} />
                <div className={VP_HOME.main}>
                    {MAIN.map(([name, glyph], place) => (
                        <Action
                            key={name}
                            glyph={glyph}
                            label={view.words.own[name]}
                            press={() => (place === 0 ? on.openForm() : on.act("more"))}
                        />
                    ))}
                </div>
                <div className={VP_HOME.grid}>
                    {GRID.map(([name, glyph]) => (
                        <button key={name} type="button" className={VP_HOME.tile} onClick={() => on.act("more")}>
                            <span className={VP_HOME.icon}>
                                <PhoneGlyph name={glyph} />
                            </span>
                            {view.words.own[name]}
                        </button>
                    ))}
                </div>
                <span className={VP_HOME.dots} aria-hidden="true" />
                <p className={VP_HOME.banner}>{view.words.banner}</p>
            </div>
            <Bar view={view} on={on} />
        </Fragment>
    )
}
