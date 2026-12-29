import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import type { DeskSkinProps, MisaDeskState } from "@/modules/types"
import { MisaGlyph, type GlyphName } from "@/components/leaves/MisaGlyph"
import { Greyed } from "./pieces"
import "./misa-window.fragment.css"

const MENU: ReadonlyArray<GlyphName> = [
    "ava",
    "overview",
    "cash",
    "bank",
    "buy",
    "sell",
    "invoice",
    "stock",
    "tools",
    "assets",
    "payroll",
    "tax",
    "costing",
]

/** The tabs of the sales module; those the simulator plays name the kind of record they open. */
const TABS: ReadonlyArray<readonly [string, string]> = [
    ["process", ""],
    ["quote", ""],
    ["order", ""],
    ["contract", ""],
    ["vouchers", "vouchers"],
    ["debt", ""],
    ["customers", "customers"],
    ["items", "items"],
    ["report", ""],
]

/** The words, the company and the tab on show, and what the buttons of the frame do. */
interface ChromeProps {
    readonly words: MisaDeskState["ui"]
    readonly company: string
    readonly current: string
    readonly openKind: (kindId: string) => void
    readonly openConnect: () => void
}

type MenuProps = Pick<ChromeProps, "words">

const Rail = (props: MenuProps): ReactElement => {
    const { words } = props
    return (
        <nav className="misa-rail">
            <span className="misa-rail__item">
                <MisaGlyph name="waffle" />
            </span>
            {["plus" as const, ...MENU].map((id) => {
                if (id === "sell") {
                    return (
                        <span
                            key={id}
                            className="misa-rail__item misa-rail__item--on"
                            title={words("menu_sell")}
                            aria-current="page"
                        >
                            <MisaGlyph name={id} />
                        </span>
                    )
                }
                const look = id === "plus" ? "misa-rail__item misa-rail__item--add" : "misa-rail__item"
                const name = words(id === "plus" ? "menu_quickAdd" : `menu_${id}`)
                return <Greyed key={id} look={look} name={name} notice={words("greyed")} glyph={id} />
            })}
        </nav>
    )
}

type TopProps = Pick<ChromeProps, "words" | "company" | "openConnect">

const Top = ({ words, company, openConnect }: TopProps): ReactElement => (
    <header className="misa-top">
        <b className="misa-top__company">{company}</b>
        <span className="misa-db">{words("database")}</span>
        <Greyed
            look="misa-search"
            name={words("search")}
            notice={words("greyed")}
            glyph="search"
            text={words("search")}
        />
        <span className="misa-top__button">
            <MisaGlyph name="bell" />
        </span>
        <button
            type="button"
            className="misa-top__button"
            aria-label={words("menu_connect")}
            title={words("menu_connect")}
            onClick={openConnect}
        >
            <MisaGlyph name="gear" />
        </button>
        <span className="misa-initials">{words("user")}</span>
    </header>
)

type TabsProps = Pick<ChromeProps, "words" | "current" | "openKind">

const Tabs = ({ words, current, openKind }: TabsProps): ReactElement => (
    <div className="misa-tabs">
        {TABS.map(([id, kindId]) =>
            kindId === "" ? (
                <Greyed
                    key={id}
                    look="misa-tab"
                    name={words(`tab_${id}`)}
                    notice={words("greyed")}
                    text={words(`tab_${id}`)}
                />
            ) : (
                <button
                    key={id}
                    type="button"
                    className="misa-tab"
                    aria-current={current === kindId ? "page" : undefined}
                    onClick={() => openKind(kindId)}
                >
                    {words(`tab_${id}`)}
                </button>
            ),
        )}
    </div>
)

/** What stands in the module of the frame, and what lies over the whole window: a full panel, a drawer, a dialog. */
export interface ShellContent {
    readonly module?: ReactNode
    readonly over?: ReactNode
}

/** A screen inside the frame of the accounting web app: the folded menu, the company bar, the module's tabs. */
export const inShell = (books: MisaDeskState, screen: DeskSkinProps, content: ShellContent): ReactElement => {
    const { ui: words, data } = books
    const { props, on } = screen
    return (
        <Fragment reason="external: MISA AMIS">
            <div className="misa-window">
                <Rail words={words} />
                <div className="misa-main">
                    <Top words={words} company={data.companyName} openConnect={() => on.go("connect")} />
                    <Tabs words={words} current={props.kind.id} openKind={on.openKind} />
                    <div className="misa-module">{content.module}</div>
                </div>
                {content.over}
            </div>
        </Fragment>
    )
}
