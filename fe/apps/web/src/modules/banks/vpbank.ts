import type { BankTheme } from "@/modules/types"
import { PLAIN_FLOW } from "./flow"

/** The bank app of VPBank, as far as its look goes. */
export const VPBANK: BankTheme = {
    id: "vpbank",
    name: "VPBank",
    logo: { file: "vpbank.svg", width: 154, height: 35, whole: "0 0 154 35", mark: "0 0 42 35", isFull: true },
    money: { group: ",", before: "", after: " VND" },
    words: "content",
    isPaleTop: false,
    isHidden: true,
    head: "brand",
    sections: ["account", "shortcuts", "grid", "recent"],
    shortcuts: ["send", "save", "card", "loan", "gift"],
    grid: ["power", "topup", "water", "bill", "data", "history", "pay", "more"],
    columns: 4,
    bar: { kind: "tabs", items: ["home", "card", "scan", "bill", "more"] },
    flow: PLAIN_FLOW,
    form: ["payees", "bank", "number", "holder", "amount", "content"],
    scanRow: [],
    hasReceivers: false,
}
