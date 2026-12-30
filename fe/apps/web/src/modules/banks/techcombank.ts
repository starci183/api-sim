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
    isPaleTop: true,
    isDarkReceipt: true,
    isHidden: true,
    head: "picture",
    sections: [],
    shortcuts: [],
    grid: [],
    columns: 5,
    bar: { kind: "none", items: [] },
    flow: {
        form: "sentence",
        check: "overlay",
        history: "dated",
        scan: "viewfinder",
        home: "seasonal",
        detail: "risen",
        banks: "asked",
        top: "bar",
    },
    form: [],
    scanRow: [],
    hasReceivers: true,
}
