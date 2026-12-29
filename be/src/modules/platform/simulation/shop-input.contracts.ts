import type { ShopPlace } from "@modules/platform/simulation-vendor"

/** Values by key, as a plain object or as the map a request body is read into. */
export type ShopKeyed<Value> = Readonly<Record<string, Value>> | ReadonlyMap<string, Value>

/** What a caller gives of the profile at one place; a missing field stays as it is. */
export interface ShopAccountInput {
    /** The shown name. */
    readonly name?: string
    /** A picture as a `data:` URL; null takes it away. */
    readonly logo?: string | null
    /** A picture as a `data:` URL; null takes it away. */
    readonly cover?: string | null
    /** The kind of business. */
    readonly kind?: string
    /** One or two sentences. */
    readonly description?: string
    /** What a customer reads first. */
    readonly greeting?: string
    /** A Vietnamese number, or empty. */
    readonly phone?: string
    /** The street address. */
    readonly address?: string
    /** How many people follow it. */
    readonly followers?: number
    /** The mark of a verified account. */
    readonly verified?: boolean
    /** The name in links there. */
    readonly handle?: string
}

/** What a caller gives of the account at a vendor that declares the form of one. */
export interface ShopVendorAccountInput extends Omit<ShopAccountInput, "handle"> {
    /** What the vendor calls the account, by key. */
    readonly fields?: ShopKeyed<string>
}

/** The same by the id of the vendor. */
export type ShopVendorAccountInputs = ShopKeyed<ShopVendorAccountInput>

/** What a caller gives of a bank account. */
export interface ShopBankAccountInput {
    /** The key of an account the shop has; absent for a new one. */
    readonly id?: string
    /** The short name of the bank. */
    readonly bank: string
    /** 6 to 19 digits. */
    readonly number: string
    /** The shop's name in capitals without accents when absent. */
    readonly holder?: string
}

/** What a caller gives of a shop; a missing field stays as it is. */
export interface ShopInput extends Partial<Record<ShopPlace, ShopAccountInput>> {
    /** What the simulator calls it; a new shop starts with it as its name at every place. */
    readonly name?: string
    /** The accounts at the vendors that declare the form of one; a vendor left out keeps its own. */
    readonly places?: ShopVendorAccountInputs
    /** The whole list; absent keeps it. */
    readonly bankAccounts?: ReadonlyArray<ShopBankAccountInput>
}
