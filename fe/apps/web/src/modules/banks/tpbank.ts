import type { BankTheme } from "@/modules/types"
import { PLAIN_FLOW } from "./flow"

/** The bank app of TPBank, as far as its look goes. */
export const TPBANK: BankTheme = {
    id: "tpbank",
    name: "TPBank",
    logo: { file: "tpbank.png", width: 226, height: 50, whole: "0 0 226 50", mark: "0 0 52 50", isFull: true },
    money: { group: ",", before: "", after: " VND" },
    words: "content",
    isPaleTop: false,
    isHidden: false,
    head: "greeting",
    sections: ["account", "shortcuts", "grid", "recent"],
    shortcuts: ["send", "lookup", "myQr"],
    grid: ["send", "bill", "topup", "save", "card", "gift", "scan", "more"],
    columns: 4,
    bar: { kind: "none", items: [] },
    flow: PLAIN_FLOW,
    form: ["payees", "bank", "number", "holder", "amount", "content"],
    scanRow: [],
    hasReceivers: false,
}
