import type { GlyphDrawing } from "./drawing"

/** The names of the glyphs below. */
export type BankGlyphName =
    | "bank/bank"
    | "bank/chart"
    | "bank/grid"
    | "bank/wallet"
    | "bank/chat"
    | "bank/back"
    | "bank/send"
    | "bank/scan"
    | "bank/check"
    | "bank/bill"
    | "bank/topup"
    | "bank/save"
    | "bank/card"
    | "bank/gift"
    | "bank/history"
    | "bank/bell"
    | "bank/eye"
    | "bank/search"
    | "bank/home"
    | "bank/user"

/** A glyph of the bank app drawn by one line on a square of 28 points. */
const lined = (path: string): GlyphDrawing => ({ width: 28, height: 28, stroke: 2, shapes: <path d={path} /> })

/** The glyphs of the bank app and of the SePay list. */
export const BANK_GLYPHS: Readonly<Record<BankGlyphName, GlyphDrawing>> = {
    "bank/bill": lined("M7 3h14v22l-3.5-2-3.5 2-3.5-2-3.5 2zM11 10h6M11 15h6"),
    "bank/topup": lined("M8 3h12v22H8zM12 21h4"),
    "bank/save": lined("M5 13a9 7 0 1 0 18 0 9 7 0 1 0-18 0M10 19v5M18 19v5"),
    "bank/card": lined("M3 7h22v14H3zM3 12h22"),
    "bank/gift": lined("M4 10h20v5H4zM6 15v10h16V15M14 10v15M14 10C7 10 9 3 14 10c5-7 7 0 0 0"),
    "bank/history": lined("M14 4a10 10 0 1 0 0 20 10 10 0 0 0 0-20M14 9v5l4 3"),
    "bank/bell": lined("M7 20v-7a7 7 0 0 1 14 0v7l2 1H5zM12 25h4"),
    "bank/eye": lined("M3 14c6-9 16-9 22 0-6 9-16 9-22 0zM14 11a3 3 0 1 0 0 6 3 3 0 0 0 0-6"),
    "bank/search": lined("M12 5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15M18 18l5 5"),
    "bank/home": lined("M4 13 14 5l10 8v11H4z"),
    "bank/user": lined("M14 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10M5 24c1-7 17-7 18 0"),
    "bank/bank": lined("M4 11 14 5l10 6zM7 12v9M12 12v9M16 12v9M21 12v9M4 23h20"),
    "bank/chart": lined("M5 23V14M11 23V9M17 23v-6M23 23V5"),
    "bank/grid": lined("M5 5h7v7H5zM16 5h7v7h-7zM5 16h7v7H5zM16 16h7v7h-7z"),
    "bank/wallet": lined("M4 8h18v4h2v11H4zM18 17h6"),
    "bank/chat": lined("M5 6h18v13H12l-5 4v-4H5z"),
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
