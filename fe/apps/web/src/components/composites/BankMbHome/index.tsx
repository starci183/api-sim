import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph, type PhoneGlyphName } from "@/components/branches/PhoneGlyph"
import type { BankAct, BankActions, BankView } from "@/modules/types"
import { MB_HOME } from "./classNames"

/** What the home is drawn from. */
type BankMbHomeProps = { readonly view: BankView; readonly on: BankActions }

/** The round buttons right of the mark. */
const ROUNDS: ReadonlyArray<PhoneGlyphName> = ["bank/bot", "bank/search", "bank/bell", "bank/menu"]

/** The four actions under the head of the white sheet. */
const TILES: ReadonlyArray<readonly [string, PhoneGlyphName]> = [
    ["tile_transfer", "bank/send"],
    ["tile_topup", "bank/phone"],
    ["tile_saving", "bank/save"],
    ["tile_loan", "bank/wallet"],
]

/** The round icons of the lower block. */
const CIRCLES: ReadonlyArray<readonly [string, PhoneGlyphName]> = [
    ["fun_lucky", "bank/gift"],
    ["fun_flight", "bank/ticket"],
    ["fun_lottery", "bank/star"],
    ["fun_data", "bank/phone"],
]

/** The places of the bar on both sides of its QR button. */
const BAR: ReadonlyArray<readonly [string, PhoneGlyphName, BankAct]> = [
    ["bar_home", "bank/home", "more"],
    ["bar_card", "bank/card", "card"],
    ["bar_gift", "bank/gift", "gift"],
    ["bar_more", "bank/menu", "more"],
]

/** The blue head: the mark, the round buttons, the picture of the person and the card of the balance. */
const Head = (props: BankMbHomeProps): ReactElement => {
    const { view, on } = props
    return (
        <span className={MB_HOME.head}>
            <span className={MB_HOME.brand}>
                <PhoneGlyph name="bank/star" />
                <b>{view.words.own.brand}</b>
            </span>
            {ROUNDS.map((glyph) => (
                <button
                    key={glyph}
                    type="button"
                    className={MB_HOME.round}
                    aria-label={view.words.acts.more}
                    onClick={() => on.act("more")}
                >
                    <PhoneGlyph name={glyph} />
                </button>
            ))}
            <span className={MB_HOME.who}>
                <span className={MB_HOME.face} aria-hidden="true">
                    <PhoneGlyph name="bank/user" />
                </span>
                <button type="button" className={MB_HOME.rank} onClick={() => on.act("more")}>
                    {view.words.own.rank}
                </button>
            </span>
            <span className={MB_HOME.card}>
                <span className={MB_HOME.label}>
                    {view.words.own.total}
                    <button type="button" aria-label={view.words.showBalance} onClick={on.toggleBalance}>
                        <PhoneGlyph name="bank/eye" />
                    </button>
                </span>
                <button type="button" className={MB_HOME.total} onClick={() => on.act("history")}>
                    {view.isBalanceShown ? view.balance : view.words.own.hidden}
                </button>
                <button type="button" className={MB_HOME.profit} onClick={() => on.act("more")}>
                    {view.words.own.profit}
                </button>
            </span>
        </span>
    )
}

/** The blue bar that floats over the foot of the home, the QR button in its middle. */
const Bar = (props: BankMbHomeProps): ReactElement => (
    <nav className={MB_HOME.bar}>
        {BAR.map(([name, glyph, act], place) => (
            <button
                key={name}
                type="button"
                className={MB_HOME.item}
                data-place={place}
                data-active={place === 0}
                onClick={() => props.on.act(act)}
            >
                <PhoneGlyph name={glyph} />
                <span>{props.view.words.own[name]}</span>
            </button>
        ))}
        <button
            type="button"
            className={MB_HOME.qr}
            aria-label={props.view.words.scan}
            onClick={() => props.on.act("scan")}
        >
            <PhoneGlyph name="bank/qr" />
        </button>
    </nav>
)

/** What one round or square tile is drawn from. */
type TileProps = {
    readonly look: string
    readonly glyph: PhoneGlyphName
    readonly label: string | undefined
    readonly press: () => void
}

const Tile = (props: TileProps): ReactElement => (
    <button type="button" className={props.look} onClick={props.press}>
        <span className={MB_HOME.icon}>
            <PhoneGlyph name={props.glyph} />
        </span>
        {props.label}
    </button>
)

/** MB's home: the blue picture head, a white sheet of actions, a banner, four round icons and the floating bar. */
export const BankMbHome = (props: BankMbHomeProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={MB_HOME.scroll}>
                <Head view={view} on={on} />
                <div className={MB_HOME.sheet}>
                    <div className={MB_HOME.tiles}>
                        {TILES.map(([name, glyph], place) => (
                            <Tile
                                key={name}
                                look={MB_HOME.tile}
                                glyph={glyph}
                                label={view.words.own[name]}
                                press={() => (place === 0 ? on.openForm() : on.act("more"))}
                            />
                        ))}
                    </div>
                    <button type="button" className={MB_HOME.more} onClick={() => on.act("more")}>
                        <PhoneGlyph name="bank/caret" />
                    </button>
                    <p className={MB_HOME.banner}>{view.words.banner}</p>
                    <b className={MB_HOME.title}>{view.words.own.fun}</b>
                    <div className={MB_HOME.tiles}>
                        {CIRCLES.map(([name, glyph]) => (
                            <Tile
                                key={name}
                                look={MB_HOME.circle}
                                glyph={glyph}
                                label={view.words.own[name]}
                                press={() => on.act("more")}
                            />
                        ))}
                    </div>
                </div>
            </div>
            <Bar view={view} on={on} />
        </Fragment>
    )
}
