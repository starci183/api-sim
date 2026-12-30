import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph, type PhoneGlyphName } from "@/components/branches/PhoneGlyph"
import type { BankAct, BankActions, BankView } from "@/modules/types"
import { TC_HOME } from "./classNames"

/** What the home is drawn from. */
type BankTcHomeProps = { readonly view: BankView; readonly on: BankActions }

/** The five columns of the glass bar. */
const TOOLS: ReadonlyArray<readonly [string, PhoneGlyphName, BankAct]> = [
    ["tool_save", "bank/save", "save"],
    ["tool_bill", "bank/bill", "bill"],
    ["tool_scan", "bank/scan", "scan"],
    ["tool_yield", "bank/chart", "invest"],
    ["tool_more", "bank/arrow", "more"],
]

/** The five places of the tab bar, what each says and what it does. */
const PLACES: ReadonlyArray<readonly [string, PhoneGlyphName, BankAct]> = [
    ["bar_home", "bank/home", "more"],
    ["bar_account", "bank/wallet", "history"],
    ["bar_send", "bank/send", "send"],
    ["bar_one", "bank/gift", "gift"],
    ["bar_assets", "bank/chart", "lookup"],
]

/** The picture head: who is in, the two round buttons and the glass card of the balance. */
const Head = (props: BankTcHomeProps): ReactElement => {
    const { view, on } = props
    return (
        <div className={TC_HOME.head}>
            <button type="button" className={TC_HOME.face} onClick={() => on.act("more")}>
                <b>{view.person.split(" ").slice(-1).join("").charAt(0)}</b>
                <small>{view.words.own.rank}</small>
            </button>
            {(["bank/search", "bank/bell"] as const).map((glyph) => (
                <button
                    key={glyph}
                    type="button"
                    className={TC_HOME.round}
                    aria-label={view.words.acts.more}
                    onClick={() => on.act("more")}
                >
                    <PhoneGlyph name={glyph} />
                </button>
            ))}
            <div className={TC_HOME.card}>
                <small>{view.words.own.total}</small>
                <span>
                    <b>{view.isBalanceShown ? view.balance : view.words.own.hidden}</b>
                    <button type="button" aria-label={view.words.showBalance} onClick={on.toggleBalance}>
                        <PhoneGlyph name="bank/eye" />
                    </button>
                </span>
            </div>
        </div>
    )
}

/** Techcombank's home: the picture head, the glass bar of five, the white sheet and the tab bar. */
export const BankTcHome = (props: BankTcHomeProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={TC_HOME.page}>
                <Head view={view} on={on} />
                <div className={TC_HOME.bar}>
                    {TOOLS.map(([name, glyph, act]) => (
                        <button key={name} type="button" className={TC_HOME.tool} onClick={() => on.act(act)}>
                            <PhoneGlyph name={glyph} />
                            {view.words.own[name]}
                        </button>
                    ))}
                </div>
                <div className={TC_HOME.sheet}>
                    <b>{view.words.own.forYou}</b>
                    <p>{view.words.banner}</p>
                </div>
            </div>
            <nav className={TC_HOME.tabs}>
                {PLACES.map(([name, glyph, act], place) => (
                    <button
                        key={name}
                        type="button"
                        className={TC_HOME.item}
                        data-active={place === 0}
                        onClick={() => on.act(act)}
                    >
                        <PhoneGlyph name={glyph} />
                        <span>{view.words.own[name]}</span>
                    </button>
                ))}
            </nav>
        </Fragment>
    )
}
