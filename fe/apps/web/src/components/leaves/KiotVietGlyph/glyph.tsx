import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { KV_GLYPH } from "./classNames"
import { KIOTVIET_GLYPHS, type KiotVietGlyphName } from "./drawings"
import "./kiotviet-app.fragment.css"

/** Which glyph. */
type KiotVietGlyphProps = { readonly name: KiotVietGlyphName }

/** One line glyph of the app; the control round it says what it is. */
export const KiotVietGlyph = (props: KiotVietGlyphProps): ReactElement => (
    <Fragment reason="external: the simulated KiotViet app">
        <svg
            className={KV_GLYPH.icon}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
        >
            <path d={KIOTVIET_GLYPHS[props.name]} />
        </svg>
    </Fragment>
)
