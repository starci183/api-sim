import type { BankBarItem } from "@/modules/types"
import { BANK_GLYPHS } from "./bank"
import type { GlyphDrawing } from "./drawing"

/** The glyph of one thing a bank app offers, by what it offers. */
export type BankActGlyphName = `bank-act/${BankBarItem}`

/** The glyphs under the names of the things. */
export const BANK_ACT_GLYPHS: Readonly<Record<BankActGlyphName, GlyphDrawing>> = {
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
}
