import { numberFrom } from "@modules/platform/primitives"
import { SAMPLE_SHOP_COPY } from "./messages/shop.messages"
import type {
    ShopAccount,
    ShopBankAccount,
    ShopPlace,
    ShopProfile,
    SimulationShop,
} from "@modules/platform/simulation-vendor"

/** The places a shop has a profile at. */
export const SHOP_PLACES: ReadonlyArray<ShopPlace> = ["facebook", "zalo", "tiktok", "google", "telegram"]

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
/** The most shops one simulator holds. */
export const SHOPS_MAX = 10
/** The most bank accounts of one shop. */
export const SHOP_BANK_ACCOUNTS_MAX = 5
/** The form of a shop's id. */
export const SHOP_ID: RegExp = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/
/** The form of a bank account number. */
export const SHOP_BANK_NUMBER: RegExp = /^\d{6,19}$/
/** The form of a name in a link. */
export const SHOP_HANDLE: RegExp = /^[A-Za-z0-9][A-Za-z0-9._]{1,29}$/

/** The id of the built-in shop. */
export const SAMPLE_SHOP_ID = "tiem-mau"

/** The name in links a place gets from the shop's id when nobody chose one. */
const HANDLES: Readonly<Record<ShopPlace, (id: string) => string>> = {
    facebook: (id) => id.replaceAll("-", "."),
    tiktok: (id) => id.replaceAll("-", ""),
    telegram: (id) => `${id.replaceAll("-", "_")}_bot`,
    zalo: () => "",
    google: () => "",
}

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

/** What a place shows of a shop nobody has set up there. */
export const plainAccount = (shopId: string, place: ShopPlace, name: string): ShopAccount => ({
    ...plainProfile(name),
    handle: HANDLES[place](shopId),
})

/** The profile of every place, made by one function. */
export const accountsOf = (at: (place: ShopPlace) => ShopAccount): SimulationShop["accounts"] => ({
    facebook: at("facebook"),
    zalo: at("zalo"),
    tiktok: at("tiktok"),
    google: at("google"),
    telegram: at("telegram"),
})

/** What the built-in shop shows at each place: the answers the vendors gave before there were shops. */
const SAMPLE_ACCOUNTS: Readonly<Record<ShopPlace, Partial<ShopAccount>>> = {
    facebook: { kind: SAMPLE_SHOP_COPY.kind, greeting: SAMPLE_SHOP_COPY.greeting, followers: 128, handle: "tiem.mau" },
    zalo: {
        description: SAMPLE_SHOP_COPY.description,
        greeting: SAMPLE_SHOP_COPY.greeting,
        followers: 1,
        verified: true,
    },
    tiktok: {
        description: SAMPLE_SHOP_COPY.bio,
        followers: 1280,
        handle: "tiemmau",
    },
    google: { kind: SAMPLE_SHOP_COPY.kind, phone: "84900000001", address: SAMPLE_SHOP_COPY.address },
    telegram: { greeting: SAMPLE_SHOP_COPY.greeting, handle: "tiem_mau_sim_bot" },
}

/** The built-in shop. Its two bank accounts share one connection, as they always did. */
export const SAMPLE_SHOP: SimulationShop = {
    id: SAMPLE_SHOP_ID,
    name: SAMPLE_SHOP_COPY.name,
    accounts: accountsOf((place) => ({
        ...plainAccount(SAMPLE_SHOP_ID, place, SAMPLE_SHOP_COPY.name),
        ...SAMPLE_ACCOUNTS[place],
    })),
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
