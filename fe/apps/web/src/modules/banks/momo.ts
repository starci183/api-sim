import type { BankTheme } from "@/modules/types"

/** The bank app of MoMo, as far as its look goes. */
export const MOMO: BankTheme = {
    id: "momo",
    name: "MoMo",
    logo: { file: "momo.svg", width: 72, height: 72, whole: "0 0 72 72", mark: "0 0 72 72", isFull: false },
    money: { group: ".", before: "", after: String.fromCodePoint(0x111) },
    words: "message",
    isPaleTop: true,
    home: "wallet",
    bar: "tabs",
    acts: ["send", "scan", "bill", "topup", "save", "gift", "history", "card"],
}
