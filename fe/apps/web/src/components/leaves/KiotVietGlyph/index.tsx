import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { KIOTVIET_GLYPHS, type KiotVietGlyphName } from "@/modules/config"
import { KV } from "./classNames"

/** Which glyph; with `onPress` it is a tool of a screen's head, said by `label`. */
type KiotVietGlyphProps = {
    readonly name: KiotVietGlyphName
    readonly label?: string
    readonly onPress?: () => void
    /** A tool the simulation plays is drawn like any other; one it does not play is greyed. */
    readonly isPlayed?: boolean
}

/** One line glyph of the app; unplayed, its tool is greyed and says so when pressed. */
export const KiotVietGlyph = (props: KiotVietGlyphProps): ReactElement => {
    const mark = (
        <Fragment reason="external: the simulated KiotViet app">
            <svg
                className={KV.icon}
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
    if (props.onPress === undefined) return mark
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <button type="button" data-off={props.isPlayed !== true} aria-label={props.label} onClick={props.onPress}>
                {mark}
            </button>
        </Fragment>
    )
}
