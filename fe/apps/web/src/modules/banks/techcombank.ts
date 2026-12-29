import type { BankTheme } from "@/modules/types"
import { PLAIN_FLOW } from "./flow"

/** The bank app of Techcombank, as far as its look goes. */
export const TECHCOMBANK: BankTheme = {
    id: "techcombank",
    name: "Techcombank",
    logo: {
        file: "techcombank.svg",
        width: 406,
        height: 55.35,
        whole: "0 0 406 55.35",
        mark: "324 -13.3 82 82",
        isFull: true,
    },
    money: { group: ",", before: "VND ", after: "" },
    words: "content",
    isPaleTop: false,
    isHidden: false,
    head: "brand",
    sections: ["balance", "grid", "recent"],
    shortcuts: [],
    grid: ["save", "bill", "scan", "invest", "more"],
    columns: 5,
    bar: { kind: "tabs", items: ["home", "card", "send", "gift", "lookup"] },
    flow: PLAIN_FLOW,
    form: ["payees", "bank", "number", "holder", "amount", "content"],
    scanRow: [],
    hasReceivers: false,
}
