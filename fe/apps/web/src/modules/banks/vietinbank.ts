import type { BankTheme } from "@/modules/types"
import { PLAIN_FLOW } from "./flow"

/** The bank app of VietinBank, as far as its look goes. */
export const VIETINBANK: BankTheme = {
    id: "vietinbank",
    name: "VietinBank",
    logo: {
        file: "vietinbank.svg",
        width: 566,
        height: 142,
        whole: "0 0 566 142",
        mark: "453 0 113 113",
        isFull: true,
    },
    money: { group: ",", before: "", after: " VND" },
    words: "content",
    isPaleTop: true,
    isHidden: true,
    head: "brand",
    sections: ["person", "balance", "pills", "grid", "recent"],
    shortcuts: [],
    grid: ["domestic", "bill", "save", "loan", "invest", "topup"],
    columns: 3,
    bar: { kind: "float", items: ["card", "scan", "lookup"] },
    flow: PLAIN_FLOW,
    form: ["bank", "number", "holder", "amount", "content"],
    scanRow: ["myQr"],
    hasReceivers: true,
}
