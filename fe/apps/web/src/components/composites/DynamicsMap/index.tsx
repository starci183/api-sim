import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The table on show, and the way to another. */
interface DynamicsMapProps {
    readonly words: Readonly<Record<string, string>>
    /** The table on show: its entry of the site map is marked. */
    readonly section: string
    readonly onSection: (section: string) => void
}

/** The entries of the site map this simulator plays, and the ones it only shows. */
const PLAYED: ReadonlyArray<string> = ["account", "contact", "lead", "opportunity"]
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
}

/** The glyph of an entry without one of its own. */
const PLAIN = "M4 4h12v12H4zM4 8h12"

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
        <path d={GLYPHS[props.id] ?? PLAIN} />
    </svg>
)

/** The site map of Sales Hub, which folds to glyphs where the window is narrow. */
export const DynamicsMap = (props: DynamicsMapProps): ReactElement => (
    <Fragment reason="external: Microsoft Dynamics 365 Sales Hub, simulated">
        <nav className="dynamics-map" aria-label={props.words.hub}>
            {PLAYED.map((id) => (
                <button
                    key={id}
                    type="button"
                    title={props.words[id]}
                    data-on={props.section === id}
                    onClick={() => props.onSection(id)}
                >
                    <Glyph id={id} />
                    <span>{props.words[id]}</span>
                </button>
            ))}
            {SHOWN.map((id) => (
                <details key={id} title={props.words[id]}>
                    <summary>
                        <Glyph id={id} />
                        <span>{props.words[id]}</span>
                    </summary>
                    <p>{props.words.notPlayed}</p>
                </details>
            ))}
        </nav>
    </Fragment>
)
