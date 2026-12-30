import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HOTEL_GLYPHS, type HotelGlyphName } from "@/modules/config"

/** Which glyph, and how many points wide it is. */
type HotelGlyphProps = { readonly name: HotelGlyphName; readonly size?: number }

/** One line icon of a hotel app; the words beside it, or the label of its button, say what it is. */
export const HotelGlyph = (props: HotelGlyphProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <svg
            viewBox="0 0 24 24"
            width={props.size ?? 22}
            height={props.size ?? 22}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d={HOTEL_GLYPHS[props.name]} />
        </svg>
    </Fragment>
)
