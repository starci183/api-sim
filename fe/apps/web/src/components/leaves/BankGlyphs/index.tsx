import type { BankBarItem, BankLineName, GlyphDrawing } from "@/modules/types"

/** A glyph of the bank app drawn by one line on a square of 28 points. */
const lined = (path: string): GlyphDrawing => ({ width: 28, height: 28, stroke: 2, shapes: <path d={path} /> })

/** The glyphs of the bank app and of the SePay list. */
const BANK_GLYPHS: Readonly<Record<BankLineName, GlyphDrawing>> = {
    "bank/joined": lined("m8 9 6 6 6-6M8 16l6 6 6-6"),
    "bank/qr": lined("M4 4h7v7H4zM17 4h7v7h-7zM4 17h7v7H4zM17 17h3v3h-3zM24 17v7h-4"),
    "bank/image": lined("M4 6h20v16H4zM9 10a2 2 0 1 0 .1 0M4 20l7-6 5 5 3-3 5 5"),
    "bank/dot": lined("M14 8a6 6 0 1 0 .1 0"),
    "bank/rocket": lined(
        "M17 4c4 0 7 0 7 0s0 3 0 7c0 5-6 9-9 11l-9-9c2-3 6-9 11-9zM17 11a1.5 1.5 0 1 0 .1 0M7 18l-3 6 6-3",
    ),
    "bank/warning": lined("M14 4 26 24H2zM14 11v7M14 21v.5"),
    "bank/menu": lined("M5 8h18M5 14h18M5 20h18"),
    "bank/bot": lined("M6 10h16v12H6zM14 5v5M10 15v2M18 15v2M3 14v5M25 14v5"),
    "bank/star": lined("m14 3 3.3 7.3 7.9.8-5.9 5.3 1.7 7.8-7-4-7 4 1.7-7.8-5.9-5.3 7.9-.8z"),
    "bank/incoming": lined("M20 8 8 20M8 10v10h10"),
    "bank/outgoing": lined("M8 20 20 8M10 8h10v10"),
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
    "bank/power": lined("M9 7a9 9 0 1 0 10 0M14 3v10"),
    "bank/copy": lined("M9 9h13v14H9zM6 19V5h13"),
    "bank/sliders": lined("M4 9h11m6 0h3M4 19h3m6 0h11M18 6v6M10 16v6"),
    "bank/phone": lined("M7 4h5l2 6-3 2a13 13 0 0 0 5 5l2-3 6 2v5c-9 2-19-8-17-17z"),
    "bank/book": lined("M7 4h16v20H7zM4 9h6M4 14h6M4 19h6M15 11a2.5 2.5 0 1 0 .1 0M11.5 19c1-4 6-4 7 0"),
    "bank/flash": lined("M16 3 6 16h7l-2 9 11-14h-7z"),
    "bank/gear": lined("M14 10a4 4 0 1 0 .1 0M14 3v4M14 21v4M3 14h4M21 14h4M6 6l3 3M19 19l3 3M22 6l-3 3M9 19l-3 3"),
    "bank/pin": lined("M14 25c-11-11-9-21 0-21s11 10 0 21zM14 10a3 3 0 1 0 .1 0"),
    "bank/chevron": lined("m10 6 8 8-8 8"),
    "bank/caret": lined("m7 11 7 7 7-7"),
    "bank/close": lined("M7 7l14 14M21 7 7 21"),
    "bank/info": lined("M14 3a11 11 0 1 0 .1 0M14 13v7M14 8v.5"),
    "bank/delete": lined("M9 7h16v14H9l-7-7zM13 11l6 6M19 11l-6 6"),
    "bank/arrow": lined("M5 14h17m-6-7 7 7-7 7"),
    "bank/ticket": lined("M3 8h22v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM17 8v12"),
    "bank/crown": lined("M4 21 3 8l7 5 4-8 4 8 7-5-1 13zM5 24h18"),
    "bank/hotel": lined("M4 24V6h13v18M17 12h7v12M8 10h2M12 10h2M8 15h2M12 15h2"),
    "bank/cap": lined("M2 11l12-6 12 6-12 6zM7 14v6c4 3 10 3 14 0v-6"),
    "bank/funnel": lined("M4 6h20l-8 9v8l-4-3v-5z"),
    "bank/minus": lined("M7 14h14"),
    "bank/plus": lined("M7 14h14M14 7v14"),
    "bank/scanbox": lined("M5 10V5h5M18 5h5v5M23 18v5h-5M10 23H5v-5M9 14h10"),
    "bank/down": lined("m11 8 0 0M5 11l9 8 9-8"),
    "bank/lock": lined("M7 12V9a7 7 0 0 1 14 0v3M5 12h18v12H5z"),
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

/** The glyph of one thing a bank app offers, by what it offers. */
type BankActGlyphName = `bank-act/${BankBarItem}`

/** The glyphs under the names of the things. */
const BANK_ACT_GLYPHS: Readonly<Record<BankActGlyphName, GlyphDrawing>> = {
    "bank-act/send": BANK_GLYPHS["bank/send"],
    "bank-act/domestic": BANK_GLYPHS["bank/send"],
    "bank-act/sendBank": BANK_GLYPHS["bank/bank"],
    "bank-act/scan": BANK_GLYPHS["bank/scan"],
    "bank-act/history": BANK_GLYPHS["bank/history"],
    "bank-act/lookup": BANK_GLYPHS["bank/search"],
    "bank-act/bill": BANK_GLYPHS["bank/bill"],
    "bank-act/power": BANK_GLYPHS["bank/bill"],
    "bank-act/water": BANK_GLYPHS["bank/bill"],
    "bank-act/topup": BANK_GLYPHS["bank/topup"],
    "bank-act/data": BANK_GLYPHS["bank/topup"],
    "bank-act/save": BANK_GLYPHS["bank/save"],
    "bank-act/loan": BANK_GLYPHS["bank/wallet"],
    "bank-act/card": BANK_GLYPHS["bank/card"],
    "bank-act/gift": BANK_GLYPHS["bank/gift"],
    "bank-act/invest": BANK_GLYPHS["bank/chart"],
    "bank-act/advance": BANK_GLYPHS["bank/wallet"],
    "bank-act/cash": BANK_GLYPHS["bank/wallet"],
    "bank-act/receive": BANK_GLYPHS["bank/topup"],
    "bank-act/pay": BANK_GLYPHS["bank/scan"],
    "bank-act/utility": BANK_GLYPHS["bank/grid"],
    "bank-act/finance": BANK_GLYPHS["bank/chart"],
    "bank-act/explore": BANK_GLYPHS["bank/grid"],
    "bank-act/myQr": BANK_GLYPHS["bank/scan"],
    "bank-act/more": BANK_GLYPHS["bank/grid"],
    "bank-act/places": BANK_GLYPHS["bank/home"],
    "bank-act/pick": BANK_GLYPHS["bank/card"],
    "bank-act/home": BANK_GLYPHS["bank/home"],
    "bank-act/me": BANK_GLYPHS["bank/user"],
    "bank-act/tickets": BANK_GLYPHS["bank/ticket"],
    "bank-act/openSave": BANK_GLYPHS["bank/save"],
    "bank-act/dataTopup": BANK_GLYPHS["bank/topup"],
    "bank-act/mobile": BANK_GLYPHS["bank/topup"],
    "bank-act/products": BANK_GLYPHS["bank/grid"],
    "bank-act/settings": BANK_GLYPHS["bank/gear"],
    "bank-act/savingsService": BANK_GLYPHS["bank/save"],
    "bank-act/buyData": BANK_GLYPHS["bank/topup"],
    "bank-act/hotel": BANK_GLYPHS["bank/hotel"],
    "bank-act/lucky": BANK_GLYPHS["bank/gift"],
    "bank-act/tuition": BANK_GLYPHS["bank/cap"],
    "bank-act/loanProducts": BANK_GLYPHS["bank/wallet"],
    "bank-act/community": BANK_GLYPHS["bank/user"],
    "bank-act/fastLoan": BANK_GLYPHS["bank/wallet"],
    "bank-act/payLaterWallet": BANK_GLYPHS["bank/card"],
    "bank-act/loanPay": BANK_GLYPHS["bank/wallet"],
    "bank-act/movie": BANK_GLYPHS["bank/gift"],
    "bank-act/travel": BANK_GLYPHS["bank/home"],
    "bank-act/deals": BANK_GLYPHS["bank/history"],
    "bank-act/mine": BANK_GLYPHS["bank/user"],
    "bank-act/cardTopup": BANK_GLYPHS["bank/card"],
    "bank-act/bills": BANK_GLYPHS["bank/bill"],
    "bank-act/globalx": BANK_GLYPHS["bank/chart"],
    "bank-act/fund": BANK_GLYPHS["bank/wallet"],
}

/** A glyph of a bank app: one by what it means, or one by the thing the app offers. */
export type BankGlyphName = BankLineName | BankActGlyphName

/** Every glyph of the bank apps. */
export const BankGlyphs: Readonly<Record<BankGlyphName, GlyphDrawing>> = { ...BANK_GLYPHS, ...BANK_ACT_GLYPHS }
