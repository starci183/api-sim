import type { BankTheme } from "@/modules/types"
import { PLAIN_FLOW } from "./flow"

/** The bank app of Cake, as far as its look goes. */
export const CAKE: BankTheme = {
    id: "cake",
    name: "Cake",
    logo: { file: "cake.svg", width: 180, height: 180, whole: "0 0 180 180", mark: "0 0 180 180", isFull: false },
    money: { group: ".", before: "", after: ` ${String.fromCodePoint(0x111)}` },
    words: "content",
    isPaleTop: false,
    isHidden: false,
    head: "profile",
    sections: ["pots", "grid", "recent"],
    shortcuts: [],
    grid: ["send", "history", "advance", "loan"],
    columns: 4,
    bar: { kind: "tabs", items: ["home", "save", "scan", "loan", "invest"] },
    flow: PLAIN_FLOW,
    form: ["payees", "bank", "number", "holder", "amount", "content", "chips"],
    scanRow: ["pick"],
    hasReceivers: false,
}
