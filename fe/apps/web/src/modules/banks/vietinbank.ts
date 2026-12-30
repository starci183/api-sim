import type { BankTheme } from "@/modules/types"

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
    head: "circles",
    sections: ["person", "balance", "pills", "grid"],
    shortcuts: [],
    grid: ["domestic", "mobile", "savingsService", "buyData", "bill", "hotel", "lucky", "tuition", "loanProducts"],
    columns: 3,
    bar: { kind: "float", items: ["card", "scan", "lookup"] },
    flow: { form: "staged", check: "parties", history: "tabbed", scan: "zoom" },
    form: ["sourceCard", "receiverCard", "dealTitle", "amount", "content", "category"],
    scanRow: ["gift", "pick", "history"],
    hasReceivers: true,
}
