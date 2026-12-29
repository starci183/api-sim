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
    home: "balance",
    bar: "float",
    acts: ["send", "bill", "save", "card", "history", "topup"],
}
