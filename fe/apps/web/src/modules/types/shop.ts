/** What customers see of a shop at one vendor. */
export interface ShopProfile {
    readonly name: string
    /** The id of a picture, or null. */
    readonly logo: string | null
    readonly cover: string | null
    readonly kind: string
    readonly description: string
    readonly greeting: string
    readonly phone: string
    readonly address: string
    readonly followers: number
    readonly verified: boolean
    readonly handle: string
}

/** A bank account of a shop. */
export interface ShopBankAccount {
    readonly id: string
    readonly bank: string
    readonly number: string
    readonly holder: string
    readonly connection: string
    readonly balance: number
}

/** A shop as the control API answers it. */
export interface Shop {
    readonly id: string
    readonly name: string
    readonly accounts: Readonly<Record<"facebook" | "zalo" | "tiktok" | "google" | "telegram", ShopProfile>>
    readonly bankAccounts: ReadonlyArray<ShopBankAccount>
}
