import type { BankTheme } from "@/modules/types"

/** The bank app of BIDV, as far as its look goes. */
export const BIDV: BankTheme = {
    id: "bidv",
    name: "BIDV",
    logo: { file: "bidv.png", width: 200, height: 200, whole: "36 78 128 44", mark: "36 78 128 44", isFull: true },
    money: { group: ",", before: "", after: " VND" },
    words: "content",
    isPaleTop: true,
    isDarkReceipt: true,
    isHidden: false,
    head: "picture",
    sections: [],
    shortcuts: [],
    grid: [],
    columns: 3,
    bar: { kind: "tabs", items: ["home", "gift", "scan", "products", "settings"] },
    flow: {
        form: "stacked",
        check: "listed",
        history: "days",
        scan: "viewfinder",
        home: "skyline",
        detail: "drawer",
        top: "bar",
    },
    form: [],
    scanRow: [],
    hasReceivers: false,
}
