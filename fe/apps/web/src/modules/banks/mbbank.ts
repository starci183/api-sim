import type { BankTheme } from "@/modules/types"

/** The bank app of MB Bank, as far as its look goes. */
export const MBBANK: BankTheme = {
    id: "mbbank",
    name: "MBBank",
    logo: null,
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
