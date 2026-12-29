import type { GlyphDrawing } from "./drawing"

/** The names of the glyphs below. */
export type BankGlyphName = "bank/back" | "bank/send" | "bank/scan" | "bank/check"

/** The glyphs of the bank app and of the SePay list. */
export const BANK_GLYPHS: Readonly<Record<BankGlyphName, GlyphDrawing>> = {
    "bank/back": { width: 11, height: 18, stroke: 2, shapes: <path d="M9.5 1.5 2 9l7.5 7.5" /> },
    "bank/send": { width: 28, height: 28, stroke: 2, shapes: <path d="M5 14h17m-6-7 7 7-7 7" /> },
    "bank/scan": {
        width: 28,
        height: 28,
        stroke: 2,
        shapes: (
            <path d="M4 10V6a2 2 0 0 1 2-2h4m8 0h4a2 2 0 0 1 2 2v4m0 8v4a2 2 0 0 1-2 2h-4m-8 0H6a2 2 0 0 1-2-2v-4m3-4h14" />
        ),
    },
    "bank/check": {
        width: 64,
        height: 64,
        stroke: 4,
        shapes: (
            <>
                <circle cx="32" cy="32" r="29" />
                <path d="m19 33 9 9 17-19" />
            </>
        ),
    },
}
