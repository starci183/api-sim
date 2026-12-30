import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { AGODA_ICONS } from "@/modules/config"
import type { AgodaViewBar } from "@/modules/types"

/** The tabs of the app that the simulator opens. */
type AgodaTab = "home" | "bookings" | "messages" | "menu"

/** What the bar at the foot says. */
interface AgodaTabsProps {
    readonly on: AgodaTab
    readonly bar: AgodaViewBar
    readonly go: (pageId: string) => void
    readonly openKind: (kindId: string) => void
}

const ICONS = { home: "home", calendar: "calendar", bookings: "door", messages: "chat", menu: "menu" } as const

type GlyphProps = { readonly tab: keyof typeof ICONS }

const Glyph = (props: GlyphProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <svg className="agoda-app__icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d={AGODA_ICONS[ICONS[props.tab]]} />
        </svg>
    </Fragment>
)

type TabProps = AgodaTabsProps & { readonly tab: AgodaTab }

const Tab = (props: TabProps): ReactElement => {
    const { bar, tab } = props
    const open = tab === "home" || tab === "menu" ? props.go : props.openKind
    return (
        <Fragment reason="external: the simulated vendor's app">
            <button
                type="button"
                className="agoda-app__tab"
                aria-current={props.on === tab ? "page" : undefined}
                onClick={() => open(tab)}
            >
                <Glyph tab={tab} />
                {bar.tabs[tab]}
                {tab === "messages" && bar.unread > 0 ? <span className="agoda-app__count">{bar.unread}</span> : null}
            </button>
        </Fragment>
    )
}

/** The tab bar at the foot of Agoda's hotel app; its calendar is not played. */
export const AgodaTabs = (props: AgodaTabsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <nav className="agoda-app__tabs">
            <Tab {...props} tab="home" />
            <details className="agoda-app__no" name="agoda-no">
                <summary className="agoda-app__tab agoda-app__off">
                    <Glyph tab="calendar" />
                    {props.bar.tabs.calendar}
                </summary>
                <output className="agoda-app__note">{props.bar.notHere}</output>
            </details>
            <Tab {...props} tab="bookings" />
            <Tab {...props} tab="messages" />
            <Tab {...props} tab="menu" />
        </nav>
    </Fragment>
)
