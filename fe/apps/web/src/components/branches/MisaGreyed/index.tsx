import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import { MisaGlyph, type GlyphName } from "@/components/leaves/MisaGlyph"

/** An entry the simulator does not play: its name, what it shows, and what it says once pressed. */
interface MisaGreyedProps {
    readonly name: string
    readonly notice: string
    readonly look: string
    readonly glyph?: GlyphName
    readonly text?: string
}

/** A greyed entry of the vendor's menus; pressing it says it is not simulated, leaving it takes the words away. */
export const MisaGreyed = (props: MisaGreyedProps): ReactElement => {
    const { name, notice, look, glyph, text } = props
    const [isAsked, setIsAsked] = useState(false)
    return (
        <Fragment reason="external: MISA AMIS">
            <button
                type="button"
                className={look}
                data-off="true"
                aria-label={name}
                onClick={() => setIsAsked(true)}
                onBlur={() => setIsAsked(false)}
            >
                {glyph === undefined ? null : <MisaGlyph name={glyph} />}
                {text}
            </button>
            {isAsked ? <output className="misa-na">{`${name}: ${notice}`}</output> : null}
        </Fragment>
    )
}
