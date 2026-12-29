import type { BankTheme } from "@/modules/types"

/** The bank app of Cake, as far as its look goes. */
export const CAKE: BankTheme = {
    id: "cake",
    name: "Cake",
    logo: { file: "cake.svg", width: 180, height: 180, whole: "0 0 180 180", mark: "0 0 180 180", isFull: false },
    money: { group: ".", before: "", after: ` ${String.fromCodePoint(0x111)}` },
    words: "content",
    isPaleTop: false,
    home: "sheet",
    bar: "tabs",
    acts: ["send", "history", "card", "bill"],
}
