/** What a customer sees of a shop at one place (`be/src/modules/platform/simulation/shop.contracts.ts`). */
export interface SimulationShopAccount {
    readonly name: string
    /** A picture id, or null for none. */
    readonly logo: string | null
    readonly cover: string | null
    readonly kind: string
    readonly description: string
    readonly greeting: string
    readonly followers: number
    readonly verified: boolean
    readonly handle: string
}

/** The accounts of a shop the phones of Meta draw from. */
export interface SimulationShopAccounts {
    readonly facebook: SimulationShopAccount
}

/** One shop: what the Facebook Page and Instagram show of it. */
export interface SimulationShop {
    readonly id: string
    readonly name: string
    readonly accounts: SimulationShopAccounts
}
