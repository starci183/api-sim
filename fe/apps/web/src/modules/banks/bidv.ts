import type { BankTheme } from "@/modules/types"
import { PLAIN_FLOW } from "./flow"

/** The bank app of BIDV, as far as its look goes. */
export const BIDV: BankTheme = {
    id: "bidv",
    name: "BIDV",
    logo: { file: "bidv.png", width: 200, height: 200, whole: "36 78 128 44", mark: "36 78 128 44", isFull: true },
    money: { group: ",", before: "", after: " VND" },
    words: "content",
    isPaleTop: false,
    isHidden: false,
    head: "greeting",
    sections: ["balance", "grid", "recent"],
    shortcuts: [],
    grid: ["send", "scan", "bill", "topup", "save", "history"],
    columns: 3,
    bar: { kind: "tabs", items: ["home", "pay", "scan", "utility", "me"] },
    flow: PLAIN_FLOW,
    form: ["payees", "bank", "number", "holder", "amount", "content"],
    scanRow: [],
    hasReceivers: false,
}
