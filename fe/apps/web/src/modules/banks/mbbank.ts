import type { BankTheme } from "@/modules/types"

/** The bank app of MB Bank, as far as its look goes. */
export const MBBANK: BankTheme = {
    id: "mbbank",
    name: "MBBank",
    logo: null,
    money: { group: ",", before: "", after: " VND" },
    words: "content",
    isPaleTop: false,
    home: "balance",
    bar: "tabs",
    acts: ["send", "scan", "topup", "history"],
}
