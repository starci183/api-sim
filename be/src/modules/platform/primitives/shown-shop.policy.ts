/** What a vendor's account says of a shop, as far as a store copies it. */
export interface ShownPlace {
    /** The name at the vendor. */
    readonly name: string
    /** The id of the kept logo, or null. */
    readonly logo: string | null
    /** Empty for none. */
    readonly phone: string
    /** What the vendor calls the account. */
    readonly fields: Readonly<Record<string, string>>
}

/** The account, or none at a vendor that declares no form of one. */
export type ShownPlaceOrNone = ShownPlace | null

/** The account as a store keeps it. */
export interface ShownShop {
    /** The name the screens and the API show. */
    readonly name: string
    /** The id of the kept logo, or null. */
    readonly logo: string | null
    /** Empty for none. */
    readonly phone: string
    /** The address the vendor calls the shop by. */
    readonly domain: string
}

/** A shop as its account says it is; without an account it bears the common name and nothing else. */
export const shownShopOf = (commonName: string, place: ShownPlaceOrNone): ShownShop => ({
    name: place?.name ?? commonName,
    logo: place?.logo ?? null,
    phone: place?.phone ?? "",
    domain: place?.fields.shopDomain ?? "",
})
