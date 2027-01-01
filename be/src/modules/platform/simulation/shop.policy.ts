import { numberFrom } from "@modules/platform/primitives"
import {
    SAMPLE_SHOP_COPY,
    type ShopBankAccount,
    type ShopProfile,
    type SimulationShop,
} from "@modules/platform/simulation-vendor"

/** The banks an account can be at, by the short name the payment vendor uses. */
export const SHOP_BANKS: ReadonlyArray<string> = [
    "Vietcombank",
    "VietinBank",
    "BIDV",
    "Agribank",
    "Techcombank",
    "MBBank",
    "ACB",
    "VPBank",
    "TPBank",
    "Sacombank",
]

/** The texts of a profile. */
export type ShopTextField = "name" | "kind" | "description" | "greeting" | "address"

/** The longest value of each text; a name also needs one character. */
export const SHOP_TEXT_MAX: Readonly<Record<ShopTextField, number>> = {
    name: 60,
    kind: 60,
    description: 300,
    greeting: 300,
    address: 200,
}

/** The most followers a shop can claim. */
export const SHOP_FOLLOWERS_MAX = 100_000_000
/** The most shops of one world file, and of a simulator whose shops are everybody's. */
export const SHOPS_MAX = 10
/** The most shops of one person, those of their access keys among them, where each person has their own. */
export const SHOPS_PER_PERSON_MAX = 6
/** The most shops of everybody together where each person has their own. */
export const SHOPS_OF_ALL_MAX = 200
/** The most shops one access key holds at once: enough for the workers of a test run, few enough to leave room for people. */
export const SHOPS_PER_KEY_MAX = 3
/** The most bank accounts of one shop. */
export const SHOP_BANK_ACCOUNTS_MAX = 5
/** The form of a shop's id. */
export const SHOP_ID: RegExp = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/
/** The form of a bank account number. */
export const SHOP_BANK_NUMBER: RegExp = /^\d{6,19}$/
/** The id of the built-in shop. */
export const SAMPLE_SHOP_ID = "tiem-mau"

/** What a customer sees of a shop nobody has set up: the name and nothing else. */
export const plainProfile = (name: string): ShopProfile => ({
    name,
    logo: null,
    cover: null,
    kind: "",
    description: "",
    greeting: "",
    phone: "",
    address: "",
    followers: 0,
    verified: false,
})

/** The built-in shop. Its two bank accounts share one connection, as they always did. */
export const SAMPLE_SHOP: SimulationShop = {
    id: SAMPLE_SHOP_ID,
    name: SAMPLE_SHOP_COPY.name,
    places: {},
    bankAccounts: [
        {
            id: "1",
            bank: "Vietcombank",
            number: "0000111122",
            holder: "TIEM MAU",
            connection: "",
            balance: 5_000_000,
        },
        { id: "2", bank: "MBBank", number: "0000333344", holder: "TIEM MAU", connection: "", balance: 1_200_000 },
    ],
}

/** Letters without their marks: what a bank prints. */
const plainLetters = (text: string): string =>
    text
        .normalize("NFD")
        .replaceAll(/\p{Diacritic}/gu, "")
        .replaceAll(String.fromCodePoint(0x111), "d")
        .replaceAll(String.fromCodePoint(0x110), "D")

/** The holder of a shop's bank account when nobody gave one. */
export const holderOf = (name: string): string =>
    plainLetters(name)
        .toUpperCase()
        .replaceAll(/[^A-Z0-9 ]/g, "")
        .replaceAll(/ {2,}/g, " ")
        .trim()
        .slice(0, SHOP_TEXT_MAX.name)

/** The invented bank account of a shop nobody gave one. */
export const madeBankAccount = (shopId: string, name: string): ShopBankAccount => {
    const number = `0000${numberFrom(6, "bank-account", shopId)}`
    return { id: number, bank: "Vietcombank", number, holder: holderOf(name), connection: "", balance: 0 }
}
