import type { GlyphDrawing } from "@/modules/types"
import { ZALO_TRAY_INK } from "./classNames"

/** The names of these glyphs. */
export type ZaloTrayGlyphName = `zalo/${"place" | "document"}`

/** The round glyphs of what else can be sent in the Zalo chat. */
export const ZaloTrayGlyphs: Readonly<Record<ZaloTrayGlyphName, GlyphDrawing>> = {
    "zalo/place": {
        width: 48,
        height: 48,
        stroke: 1.7,
        shapes: (
            <>
                <circle className={ZALO_TRAY_INK.sent} cx="24" cy="24" r="24" fill="currentColor" stroke="none" />
                <g className={ZALO_TRAY_INK.white} stroke="currentColor">
                    <path d="M24 33c-5-5.6-7-8.6-7-11.5a7 7 0 0 1 14 0c0 2.9-2 5.9-7 11.5z" />
                    <circle cx="24" cy="21.5" r="2.5" />
                </g>
            </>
        ),
    },
    "zalo/document": {
        width: 48,
        height: 48,
        stroke: 1.7,
        shapes: (
            <>
                <circle className={ZALO_TRAY_INK.sent} cx="24" cy="24" r="24" fill="currentColor" stroke="none" />
                <path
                    className={ZALO_TRAY_INK.white}
                    stroke="currentColor"
                    d="M19 15h7l5 5v13H19zM26 15v5h5M22 25h6M22 29h6"
                />
            </>
        ),
    },
}
