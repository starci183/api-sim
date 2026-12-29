import type { BankTheme } from "@/modules/types"

/** The bank app of Vietcombank, as far as its look goes. */
export const VIETCOMBANK: BankTheme = {
    id: "vietcombank",
    name: "Vietcombank",
    logo: {
        file: "vietcombank.png",
        width: 180,
        height: 180,
        whole: "0 0 180 180",
        mark: "0 0 180 180",
        isFull: false,
    },
    money: { group: ",", before: "", after: " VND" },
    words: "content",
    isPaleTop: true,
    isHidden: true,
    head: "picture",
    sections: ["account", "grid", "recent"],
    shortcuts: [],
    grid: ["domestic", "power", "gift", "scan", "topup", "save"],
    columns: 3,
    bar: { kind: "none", items: [] },
    form: ["source", "receiverTitle", "payees", "bank", "number", "holder", "save", "dealTitle", "amount", "content"],
    scanRow: ["pick", "history", "places"],
    hasReceivers: false,
}
