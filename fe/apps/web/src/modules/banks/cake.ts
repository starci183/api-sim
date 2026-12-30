import type { BankTheme } from "@/modules/types"

/** The bank app of Cake, as far as its look goes. */
export const CAKE: BankTheme = {
    id: "cake",
    name: "Cake",
    logo: { file: "cake.svg", width: 180, height: 180, whole: "0 0 180 180", mark: "0 0 180 180", isFull: false },
    money: { group: ".", before: "", after: ` ${String.fromCodePoint(0x111)}` },
    words: "content",
    isPaleTop: true,
    isHidden: false,
    head: "switch",
    sections: ["pots", "grid", "recent"],
    shortcuts: [],
    grid: ["send", "cardTopup", "bills", "gift", "globalx", "fund", "power", "water"],
    columns: 4,
    bar: { kind: "float", items: ["save", "loan", "scan", "card", "invest"], hasNames: true, scanName: "scanShort" },
    flow: { form: "floating", check: "summary", history: "list", scan: "frame" },
    form: [],
    scanRow: ["pick"],
    hasReceivers: true,
}
