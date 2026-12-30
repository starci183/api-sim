import type { BankTheme } from "@/modules/types"

/** The bank app of MB Bank, as far as its look goes. */
export const MBBANK: BankTheme = {
    id: "mbbank",
    name: "MBBank",
    // no file of the bank could be fetched: its name in letters of our own, with the star
    logo: { file: "mbbank.svg", width: 52, height: 20, whole: "0 0 52 20", mark: "0 0 52 20", isFull: true },
    money: { group: ",", before: "", after: " VND" },
    words: "content",
    isPaleTop: true,
    isDarkReceipt: true,
    isHidden: true,
    head: "picture",
    sections: [],
    shortcuts: [],
    grid: [],
    columns: 4,
    bar: { kind: "none", items: [] },
    flow: {
        form: "carded",
        check: "framed",
        history: "statement",
        scan: "viewfinder",
        home: "blue",
        detail: "card",
        top: "bar",
    },
    form: [],
    scanRow: [],
    hasReceivers: false,
}
