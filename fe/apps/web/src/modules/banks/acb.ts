import type { BankTheme } from "@/modules/types"

/** The bank app of ACB, as far as its look goes. */
export const ACB: BankTheme = {
    id: "acb",
    name: "ACB",
    logo: { file: "acb.svg", width: 135, height: 56, whole: "0 0 135 56", mark: "0 0 135 56", isFull: true },
    money: { group: ".", before: "", after: " VND" },
    words: "content",
    isPaleTop: true,
    isHidden: true,
    head: "greeting",
    sections: [],
    shortcuts: [],
    grid: [],
    columns: 4,
    bar: { kind: "none", items: [] },
    flow: {
        form: "sectioned",
        check: "blocks",
        history: "notices",
        scan: "viewfinder",
        home: "tiles",
        detail: "page",
        banks: "lettered",
        top: "bar",
    },
    form: [],
    scanRow: [],
    hasReceivers: false,
}
