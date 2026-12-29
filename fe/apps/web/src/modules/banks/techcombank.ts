import type { BankTheme } from "@/modules/types"

/** The bank app of Techcombank, as far as its look goes. */
export const TECHCOMBANK: BankTheme = {
    id: "techcombank",
    name: "Techcombank",
    logo: {
        file: "techcombank.svg",
        width: 406,
        height: 55.35,
        whole: "0 0 406 55.35",
        mark: "324 -13.3 82 82",
        isFull: true,
    },
    money: { group: ",", before: "VND ", after: "" },
    words: "content",
    isPaleTop: false,
    home: "balance",
    bar: "tabs",
    acts: ["send", "save", "bill", "scan", "history"],
}
