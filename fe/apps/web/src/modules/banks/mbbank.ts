import type { BankTheme } from "@/modules/types"
import { PLAIN_FLOW } from "./flow"

/** The bank app of MB Bank, as far as its look goes. */
export const MBBANK: BankTheme = {
    id: "mbbank",
    name: "MBBank",
    logo: null,
    money: { group: ",", before: "", after: " VND" },
    words: "content",
    isPaleTop: false,
    isHidden: false,
    head: "brand",
    sections: ["balance", "grid", "recent"],
    shortcuts: [],
    grid: ["send", "scan", "topup", "explore"],
    columns: 4,
    bar: { kind: "tabs", items: ["home", "card", "pay", "gift", "more"] },
    flow: PLAIN_FLOW,
    form: ["payees", "bank", "number", "holder", "amount", "content"],
    scanRow: [],
    hasReceivers: false,
}
