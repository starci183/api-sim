import type { BankTheme } from "@/modules/types"
import { PLAIN_FLOW } from "./flow"

/** The bank app of ACB, as far as its look goes. */
export const ACB: BankTheme = {
    id: "acb",
    name: "ACB",
    logo: { file: "acb.svg", width: 135, height: 56, whole: "0 0 135 56", mark: "0 0 135 56", isFull: true },
    money: { group: ".", before: "", after: " VND" },
    words: "content",
    isPaleTop: true,
    isHidden: false,
    head: "greeting",
    sections: ["balance", "grid", "recent"],
    shortcuts: [],
    grid: ["send", "lookup", "save", "loan", "card", "scan"],
    columns: 4,
    bar: { kind: "none", items: [] },
    flow: PLAIN_FLOW,
    form: ["payees", "bank", "number", "holder", "amount", "content"],
    scanRow: [],
    hasReceivers: false,
}
