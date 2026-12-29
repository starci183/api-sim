import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The strokes of each drawing on a 24 by 24 grid: our own, none of the vendor's. */
const PATHS = {
    close: "M6 6l12 12M18 6 6 18",
    caret: "m7 10 5 5 5-5",
    search: "M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM16 16l4 4",
    bell: "M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4",
    gear: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M5.6 18.4l2.2-2.2M16.2 7.8l2.2-2.2",
    plus: "M12 5v14M5 12h14",
    check: "m5 12 4 4 10-10",
    waffle: "M5 5h.01M12 5h.01M19 5h.01M5 12h.01M12 12h.01M19 12h.01M5 19h.01M12 19h.01M19 19h.01",
    file: "M6 3h9l4 4v14H6zM14 3v5h5",
    warning: "M12 4 3 20h18zM12 10v4M12 17h.01",
    ava: "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z",
    overview: "M4 20V10M10 20V4M16 20v-7M3 20h18",
    cash: "M3 7h18v10H3zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
    bank: "M3 9l9-5 9 5zM6 11v6M12 11v6M18 11v6M3 20h18",
    buy: "M3 4h3l2 11h10l2-8H7M9 20h.01M17 20h.01",
    sell: "M5 8h14l-1 13H6zM9 10V6a3 3 0 0 1 6 0v4",
    invoice: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
    stock: "M3 10l9-6 9 6v10H3zM8 20v-7h8v7",
    tools: "M14.5 3.5a5 5 0 0 0-4.8 6.8L3.5 16.5a2.1 2.1 0 0 0 3 3l6.2-6.2a5 5 0 0 0 6.8-4.8l-3 3-4-1-1-4z",
    assets: "M5 21V4h10v17M15 9h4v12M3 21h18M8 8h3M8 12h3",
    payroll: "M4 7h15v13H4zM4 7l11-4v4M19 11h-5v5h5",
    tax: "M6 18 18 6M7.5 5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM16.5 14a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
    costing: "M5 3h14v18H5zM8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01",
} as const

/** The name of one drawing. */
export type GlyphName = keyof typeof PATHS

/** Which drawing. */
type MisaGlyphProps = { readonly name: GlyphName }

/** One line icon of the MISA window. */
export const MisaGlyph = (props: MisaGlyphProps): ReactElement => (
    <Fragment reason="external: MISA AMIS">
        <svg className="misa-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d={PATHS[props.name]} />
        </svg>
    </Fragment>
)
