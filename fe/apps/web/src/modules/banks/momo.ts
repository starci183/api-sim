import type { BankTheme } from "@/modules/types"
import { PLAIN_FLOW } from "./flow"

/** The bank app of MoMo, as far as its look goes. */
export const MOMO: BankTheme = {
    id: "momo",
    name: "MoMo",
    logo: { file: "momo.svg", width: 72, height: 72, whole: "0 0 72 72", mark: "0 0 72 72", isFull: false },
    money: { group: ".", before: "", after: String.fromCodePoint(0x111) },
    words: "message",
    isPaleTop: true,
    isHidden: true,
    head: "greeting",
    sections: ["shortcuts", "wallets", "search", "grid", "recent"],
    shortcuts: ["cash", "receive", "pay", "utility"],
    grid: ["send", "sendBank", "bill", "topup", "data", "save", "history", "more"],
    columns: 4,
    bar: { kind: "tabs", items: ["home", "gift", "scan", "history", "me"] },
    flow: PLAIN_FLOW,
    form: ["receiverCard", "payees", "amount", "content", "limit"],
    scanRow: ["pick"],
    hasReceivers: false,
}
