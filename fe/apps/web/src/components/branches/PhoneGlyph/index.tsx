import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankGlyphs, type BankGlyphName } from "@/components/leaves/BankGlyphs"
import { GoogleGlyphs, type GoogleGlyphName } from "@/components/leaves/GoogleGlyphs"
import { MessengerGlyphs, type MessengerGlyphName } from "@/components/leaves/MessengerGlyphs"
import { MetaGlyphs, type MetaGlyphName } from "@/components/leaves/MetaGlyphs"
import { TelegramGlyphs, type TelegramGlyphName } from "@/components/leaves/TelegramGlyphs"
import { TiktokGlyphs, type TiktokGlyphName } from "@/components/leaves/TiktokGlyphs"
import { ZaloGlyphs, type ZaloGlyphName } from "@/components/leaves/ZaloGlyphs"
import { ZaloTrayGlyphs, type ZaloTrayGlyphName } from "@/components/leaves/ZaloTrayGlyphs"
import type { GlyphDrawing } from "@/modules/types"

/** A glyph by the app it belongs to and what it means there. */
export type PhoneGlyphName =
    | BankGlyphName
    | GoogleGlyphName
    | MessengerGlyphName
    | MetaGlyphName
    | TelegramGlyphName
    | TiktokGlyphName
    | ZaloGlyphName
    | ZaloTrayGlyphName

/** The drawing of every glyph on the phones; a vendor adds its file here. */
const PHONE_GLYPHS: Readonly<Record<PhoneGlyphName, GlyphDrawing>> = {
    ...ZaloGlyphs,
    ...ZaloTrayGlyphs,
    ...MessengerGlyphs,
    ...MetaGlyphs,
    ...BankGlyphs,
    ...GoogleGlyphs,
    ...TelegramGlyphs,
    ...TiktokGlyphs,
}

/** Which glyph of which vendor's app, and the words that say it when nothing beside it does. */
type PhoneGlyphProps = { readonly name: PhoneGlyphName; readonly label?: string }

/** One glyph of a vendor's app, drawn in the points of the phone; without `label` the control round it says what it is. */
export const PhoneGlyph = (props: PhoneGlyphProps): ReactElement => {
    const drawing = PHONE_GLYPHS[props.name]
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
