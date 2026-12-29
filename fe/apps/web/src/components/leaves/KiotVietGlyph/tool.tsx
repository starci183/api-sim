import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { KiotVietGlyphName } from "./drawings"
import { KiotVietGlyph } from "./glyph"

/** The tool's glyph, the words said of it, and what pressing it does. */
type KiotVietToolProps = { readonly name: KiotVietGlyphName; readonly label: string; readonly onPress: () => void }

/** A tool of a screen's head that the simulation does not play: greyed, and it says so when pressed. */
export const KiotVietTool = (props: KiotVietToolProps): ReactElement => (
    <Fragment reason="external: the simulated KiotViet app">
        <button type="button" data-off="true" aria-label={props.label} onClick={props.onPress}>
            <KiotVietGlyph name={props.name} />
        </button>
    </Fragment>
)
