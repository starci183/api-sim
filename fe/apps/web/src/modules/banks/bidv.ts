import type { BankTheme } from "@/modules/types"

/** The bank app of BIDV, as far as its look goes. */
export const BIDV: BankTheme = {
    id: "bidv",
    name: "BIDV",
    logo: { file: "bidv.png", width: 200, height: 200, whole: "36 78 128 44", mark: "36 78 128 44", isFull: true },
    money: { group: ",", before: "", after: " VND" },
    words: "content",
    isPaleTop: false,
    home: "account",
    bar: "tabs",
    acts: ["send", "scan", "bill", "history", "topup", "save"],
}
