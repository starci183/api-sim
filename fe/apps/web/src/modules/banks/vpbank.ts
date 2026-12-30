import type { BankTheme } from "@/modules/types"

/** The bank app of VPBank, as far as its look goes. */
export const VPBANK: BankTheme = {
    id: "vpbank",
    name: "VPBank",
    logo: { file: "vpbank.svg", width: 154, height: 35, whole: "0 0 154 35", mark: "0 0 42 35", isFull: true },
    money: { group: " ", before: "", after: " \u20ab" },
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
        form: "underlined",
        check: "paired",
        history: "lined",
        scan: "viewfinder",
        home: "green",
        detail: "status",
        banks: "rows",
        top: "bar",
    },
    form: [],
    scanRow: [],
    hasReceivers: false,
}
