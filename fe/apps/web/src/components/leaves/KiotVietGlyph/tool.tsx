import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { KiotVietGlyphName } from "./drawings"
import { KiotVietGlyph } from "./glyph"

/** The tool's glyph, the words said of it, and what pressing it does. */
type KiotVietToolProps = {
    readonly name: KiotVietGlyphName
    readonly label: string
    readonly onPress: () => void
    /** A tool the simulation plays is drawn like any other; one it does not play is greyed. */
    readonly isPlayed?: boolean
}

/** A tool of a screen's head; unplayed, it is greyed and says so when pressed. */
export const KiotVietTool = (props: KiotVietToolProps): ReactElement => (
    <Fragment reason="external: the simulated KiotViet app">
        <button type="button" data-off={props.isPlayed !== true} aria-label={props.label} onClick={props.onPress}>
            <KiotVietGlyph name={props.name} />
        </button>
    </Fragment>
)
