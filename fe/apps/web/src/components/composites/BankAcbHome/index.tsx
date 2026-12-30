import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankArt, type BankArtName } from "@/components/leaves/BankArt"
import { PhoneGlyph, type PhoneGlyphName } from "@/components/branches/PhoneGlyph"
import type { BankAct, BankActions, BankView } from "@/modules/types"
import { ACB_HOME } from "./classNames"

/** What the home is drawn from. */
type BankAcbHomeProps = { readonly view: BankView; readonly on: BankActions }

/** The four services of the white card. */
const SERVICES: ReadonlyArray<readonly [string, PhoneGlyphName]> = [
    ["service_account", "bank/user"],
    ["service_saving", "bank/save"],
    ["service_loan", "bank/wallet"],
    ["service_card", "bank/card"],
]

/** The cards of the sideways row under the services. */
const OTHERS: ReadonlyArray<readonly [string, BankArtName]> = [
    ["other_pay", "phone"],
    ["other_shop", "shop"],
    ["other_video", "video"],
]

/** The places of the bar, and what each does; the middle one sends money. */
const BAR: ReadonlyArray<readonly [BankAct | "home", PhoneGlyphName]> = [
    ["home", "bank/home"],
    ["scan", "bank/qr"],
    ["send", "bank/send"],
    ["pay", "bank/bill"],
    ["more", "bank/menu"],
]

/** The initials, the greeting and the two round buttons. */
const Top = (props: BankAcbHomeProps): ReactElement => {
    const initials = props.view.person
        .split(" ")
        .slice(-2)
        .map((part) => part.charAt(0))
        .join("")
    return (
        <span className={ACB_HOME.top}>
            <span className={ACB_HOME.face} aria-hidden="true">
                {initials}
            </span>
            <span className={ACB_HOME.hello}>
                <span>{props.view.words.greeting}</span>
                <b>{props.view.person}</b>
            </span>
            {(["bank/bot", "bank/bell"] as const).map((glyph) => (
                <button
                    key={glyph}
                    type="button"
                    className={ACB_HOME.round}
                    aria-label={props.view.words.acts.more}
                    onClick={() => props.on.act("more")}
                >
                    <PhoneGlyph name={glyph} />
                </button>
            ))}
        </span>
    )
}

/** The bar under the home, with the round button of the transfer raised in its middle. */
const Bar = (props: BankAcbHomeProps): ReactElement => {
    const press = (act: BankAct | "home"): void => {
        if (act === "send") return props.on.openForm()
        props.on.act(act === "home" ? "more" : act)
    }
    return (
        <nav className={ACB_HOME.bar}>
            {BAR.map(([act, glyph]) => (
                <button
                    key={act}
                    type="button"
                    className={act === "send" ? ACB_HOME.send : ACB_HOME.item}
                    data-active={act === "home"}
                    onClick={() => press(act)}
                >
                    <PhoneGlyph name={glyph} />
                    <span>{props.view.words.own[`bar_${act}`]}</span>
                </button>
            ))}
        </nav>
    )
}

/** The balance and the points, side by side. */
const Tiles = (props: BankAcbHomeProps): ReactElement => (
    <div className={ACB_HOME.tiles}>
        <span className={ACB_HOME.balance}>
            <button type="button" aria-label={props.view.words.showBalance} onClick={props.on.toggleBalance}>
                <PhoneGlyph name="bank/eye" />
                {props.view.words.own.available}
            </button>
            <button type="button" onClick={() => props.on.act("history")}>
                {props.view.isBalanceShown ? props.view.balance : `*** ${props.view.unit}`}
            </button>
        </span>
        <button type="button" className={ACB_HOME.rewards} onClick={() => props.on.act("gift")}>
            <span>{props.view.words.own.rewards}</span>
            <b>{props.view.words.own.points}</b>
        </button>
    </div>
)

/** ACB's home: the greeting, the balance and the points side by side, a banner, the services and the bar. */
export const BankAcbHome = (props: BankAcbHomeProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={ACB_HOME.scroll}>
                <Top view={view} on={on} />
                <Tiles view={view} on={on} />
                <p className={ACB_HOME.banner}>{view.words.banner}</p>
                <span className={ACB_HOME.head}>
                    <b>{view.words.own.bankServices}</b>
                    <button type="button" onClick={() => on.act("finance")}>
                        {view.words.own.overview}
                    </button>
                </span>
                <div className={ACB_HOME.services}>
                    {SERVICES.map(([name, glyph]) => (
                        <button key={name} type="button" onClick={() => on.act("more")}>
                            <PhoneGlyph name={glyph} />
                            {view.words.own[name]}
                        </button>
                    ))}
                </div>
                <b className={ACB_HOME.head}>{view.words.own.otherServices}</b>
                <div className={ACB_HOME.others}>
                    {OTHERS.map(([name, art]) => (
                        <button key={name} type="button" className={ACB_HOME.other} onClick={() => on.act("more")}>
                            <BankArt name={art} place={ACB_HOME.art} />
                            {view.words.own[name]}
                        </button>
                    ))}
                </div>
            </div>
            <Bar view={view} on={on} />
        </Fragment>
    )
}
