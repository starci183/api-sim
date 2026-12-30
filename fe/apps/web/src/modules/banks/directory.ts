import { BANKS } from "./index"
import type { BankLogoData } from "@/modules/types"

/** A bank of the list a receiver is picked from; its full name is in the catalogue under its code. */
export interface DirectoryBank {
    readonly code: string
    readonly short: string
}

/** The banks of the list, in the order the list starts with. */
export const DIRECTORY: ReadonlyArray<DirectoryBank> = [
    { code: "vietcombank", short: "Vietcombank" },
    { code: "bidv", short: "BIDV" },
    { code: "vietinbank", short: "VietinBank" },
    { code: "agribank", short: "Agribank" },
    { code: "abbank", short: "ABBANK" },
    { code: "acb", short: "ACB" },
    { code: "anz", short: "ANZ" },
    { code: "bacabank", short: "BacABank" },
    { code: "bangkokbank", short: "BangkokBank" },
    { code: "mbbank", short: "MBBank" },
    { code: "techcombank", short: "Techcombank" },
    { code: "tpbank", short: "TPBank" },
    { code: "vpbank", short: "VPBank" },
]

/** The logo kept for a bank of the list, if there is one. */
export const logoOf = (code: string): BankLogoData | null => BANKS.find((each) => each.id === code)?.logo ?? null

/** A name as two of them are compared: the letters alone, in lower case. */
export const bankKeyOf = (name: string): string => name.toLowerCase().replaceAll(/[^a-z]/g, "")

/** A person's name as a transfer text carries it: without marks. */
export const plainOf = (name: string): string =>
    name
        .normalize("NFD")
        .replaceAll(/\p{M}/gu, "")
        .replaceAll(String.fromCodePoint(0x111), "d")
        .replaceAll(String.fromCodePoint(0x110), "D")

/** The logo kept for a bank named the way an account names it, if there is one. */
export const logoOfName = (name: string): BankLogoData | null =>
    BANKS.find((each) => bankKeyOf(each.name) === bankKeyOf(name))?.logo ?? null
