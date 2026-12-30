import type { BankTheme } from "@/modules/types"

/** The bank app of TPBank, as far as its look goes. */
export const TPBANK: BankTheme = {
    id: "tpbank",
    name: "TPBank",
    logo: { file: "tpbank.png", width: 226, height: 50, whole: "0 0 226 50", mark: "0 0 52 50", isFull: true },
    money: { group: ",", before: "", after: " VND" },
    words: "content",
    isPaleTop: false,
    isHidden: true,
    head: "greeting",
    sections: [],
    shortcuts: [],
    grid: [],
    columns: 4,
    bar: { kind: "none", items: [] },
    flow: {
        form: "chat",
        check: "spoken",
        history: "talked",
        scan: "viewfinder",
        home: "purple",
        detail: "bubble",
        top: "bar",
    },
    form: [],
    scanRow: [],
    hasReceivers: true,
}
