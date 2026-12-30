import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { MisaGreyed } from "@/components/branches/MisaGreyed"
import { MisaMenu, MisaMenuRail } from "@/components/composites/MisaMenu"
import { MisaGlyph } from "@/components/leaves/MisaGlyph"
import type { DeskSkinProps, MisaDeskState } from "@/modules/types"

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

type TopProps = Pick<ChromeProps, "words" | "company" | "openConnect">

const Top = ({ words, company, openConnect }: TopProps): ReactElement => (
    <header className="misa-top">
        <MisaMenu words={words} />
        <b className="misa-top__company">{company}</b>
        <span className="misa-db">{words("database")}</span>
        <MisaGreyed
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
                <MisaGreyed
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

/** The books, the screen, and what stands in the module and over the whole window: a full panel, a drawer. */
interface MisaShellProps {
    readonly books: MisaDeskState
    readonly screen: DeskSkinProps
    readonly module?: ReactNode
    readonly over?: ReactNode
}

/** A screen inside the frame of the accounting web app: the folded menu, the company bar, the module's tabs. */
export const MisaShell = (props: MisaShellProps): ReactElement => {
    const { ui: words, data } = props.books
    const { props: view, on } = props.screen
    return (
        <Fragment reason="external: MISA AMIS">
            <div className="misa-window">
                <MisaMenuRail words={words} />
                <div className="misa-main">
                    <Top words={words} company={data.companyName} openConnect={() => on.go("connect")} />
                    <Tabs words={words} current={view.kind.id} openKind={on.openKind} />
                    <div className="misa-module">{props.module}</div>
                </div>
                {props.over}
            </div>
        </Fragment>
    )
}
