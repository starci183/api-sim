import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BANK_GLYPHS, type BankGlyphName } from "./bank"
import { BANK_ACT_GLYPHS, type BankActGlyphName } from "./bank-acts"
import { GOOGLE_GLYPHS, type GoogleGlyphName } from "./google"
import type { GlyphDrawing } from "./drawing"
import { TIKTOK_GLYPHS, type TiktokGlyphName } from "./tiktok"
import { MESSENGER_GLYPHS, type MessengerGlyphName } from "./messenger"
import { META_GLYPHS, type MetaGlyphName } from "./meta"
import { ZALO_GLYPHS, type ZaloGlyphName } from "./zalo"

/** A glyph by the app it belongs to and what it means there. */
export type PhoneGlyphName =
    | MessengerGlyphName
    | MetaGlyphName
    | ZaloGlyphName
    | BankGlyphName
    | BankActGlyphName
    | GoogleGlyphName
    | TiktokGlyphName

const DRAWINGS: Readonly<Record<PhoneGlyphName, GlyphDrawing>> = {
    ...ZALO_GLYPHS,
    ...MESSENGER_GLYPHS,
    ...META_GLYPHS,
    ...BANK_GLYPHS,
    ...BANK_ACT_GLYPHS,
    ...GOOGLE_GLYPHS,
    ...TIKTOK_GLYPHS,
}

/** Which glyph of which vendor's app, and the words that say it when nothing beside it does. */
type PhoneGlyphProps = { readonly name: PhoneGlyphName; readonly label?: string }

/** One glyph of a vendor's app, drawn in the points of the phone; without `label` the control round it says what it is. */
export const PhoneGlyph = (props: PhoneGlyphProps): ReactElement => {
    const drawing = DRAWINGS[props.name]
    const isDrawnByLine = drawing.stroke !== undefined
    return (
        <Fragment reason="external: the simulated vendor's app">
            <svg
                viewBox={`0 0 ${drawing.width} ${drawing.height}`}
                width={drawing.width}
                height={drawing.height}
                fill={isDrawnByLine ? "none" : "currentColor"}
                stroke={isDrawnByLine ? "currentColor" : "none"}
                strokeWidth={drawing.stroke}
                strokeLinecap="round"
                strokeLinejoin="round"
                focusable="false"
                {...(props.label === undefined ? { "aria-hidden": true } : { role: "img", "aria-label": props.label })}
            >
                {drawing.shapes}
            </svg>
        </Fragment>
    )
}
