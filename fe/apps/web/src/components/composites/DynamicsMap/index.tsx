import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskWords, DynamicsTable } from "@/modules/types"

/** The table on show, and the way to another. */
interface DynamicsMapProps {
    readonly say: DeskWords
    /** The table on show: its entry of the site map is marked. */
    readonly section: DynamicsTable
    readonly onSection: (section: DynamicsTable) => void
}

/** The entries of the site map this simulator plays, and the ones it only shows. */
const PLAYED: ReadonlyArray<DynamicsTable> = ["account", "contact", "lead", "opportunity"]
const SHOWN: ReadonlyArray<string> = [
    "activities",
    "dashboards",
    "competitors",
    "quotes",
    "orders",
    "invoices",
    "products",
]

/** One plain glyph for each entry, so the folded map stays readable. */
const GLYPHS: Readonly<Record<string, string>> = {
    account: "M3 17V3h8v14M11 8h6v9M6 6h2M6 9h2M6 12h2",
    contact: "M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM3 17c1-3 4-5 7-5s6 2 7 5",
    lead: "M10 3v14M3 10h14M5 5l10 10M15 5 5 15",
    opportunity: "M3 16l5-6 4 3 5-8M13 5h4v4",
    menu: "M3 5h14M3 10h14M3 15h14",
    activities: "M5 3h10v14H5zM8 2h4v3H8zM7.5 11l2 2 3.5-4",
    dashboards: "M3,3h6v8H3zM11,3h6v5h-6zM11,10h6v7h-6zM3,13h6v4H3z",
    competitors: "M7 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 17c0-3 2-5 5-5s5 2 5 5M13 4a3 3 0 0 1 0 6M14 12c2 0 4 2 4 5",
    quotes: "M5 2h7l4 4v12H5zM12 2v4h4M8 10h5M8 13h5",
    orders: "M3 4h2l2 9h8l2-6H6M8 17h.1M14 17h.1",
    invoices: "M5 2h10v16l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5zM8 6h4M8 9h4M8 12h2",
    products: "M10 2l7 4v8l-7 4-7-4V6zM3 6l7 4 7-4M10 10v8",
}

/** One entry's glyph. */
interface GlyphProps {
    readonly id: string
}

const Glyph = (props: GlyphProps): ReactElement => (
    <svg
        className="dynamics-glyph"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
    >
        <path d={GLYPHS[props.id]} />
    </svg>
)

/** The site map of Sales Hub, which folds to glyphs where the window is narrow. */
export const DynamicsMap = (props: DynamicsMapProps): ReactElement => {
    // narrow, the map is a menu behind a button; wide, the button is not there and the map always is
    const [isOpen, setIsOpen] = useState(false)
    const choose = (section: DynamicsTable): void => {
        setIsOpen(false)
        props.onSection(section)
    }
    return (
        <Fragment reason="external: Microsoft Dynamics 365 Sales Hub, simulated">
            <button type="button" className="dynamics-menu" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
                <Glyph id="menu" />
                <span>{props.say(`app.${props.section}`)}</span>
            </button>
            {isOpen ? (
                <button
                    type="button"
                    className="dynamics-shade"
                    aria-label={props.say("app.hub")}
                    onClick={() => setIsOpen(false)}
                />
            ) : null}
            <nav className="dynamics-map" aria-label={props.say("app.hub")} data-open={isOpen}>
                {PLAYED.map((id) => (
                    <button
                        key={id}
                        type="button"
                        title={props.say(`app.${id}`)}
                        data-on={props.section === id}
                        onClick={() => choose(id)}
                    >
                        <Glyph id={id} />
                        <span>{props.say(`app.${id}`)}</span>
                    </button>
                ))}
                {SHOWN.map((id) => (
                    <details key={id} title={props.say(`app.${id}`)}>
                        <summary>
                            <Glyph id={id} />
                            <span>{props.say(`app.${id}`)}</span>
                        </summary>
                        <p>{props.say("app.notPlayed")}</p>
                    </details>
                ))}
            </nav>
        </Fragment>
    )
}
