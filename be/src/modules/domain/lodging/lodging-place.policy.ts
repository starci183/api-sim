/** What a simulated property shows of the shop's account at its vendor. */
export interface LodgingProperty {
    /** The name of the property. */
    propertyName: string
    /** The vendor's id of the property. */
    propertyId: string
    /** The id of the kept photo, or null. */
    propertyLogo: string | null
    /** The street address; empty for none. */
    propertyAddress: string
}

/** The account of a shop as a vendor keeps it. */
export interface LodgingAccount {
    /** The name of the place. */
    readonly name: string
    /** The id of the kept photo. */
    readonly logo?: string | null
    /** The street address. */
    readonly address?: string | null
    /** The values of the account, by key. */
    readonly fields: Readonly<Record<string, string>>
}

/** An account, or none for a shop that has not opened one. */
export type OptionalLodgingAccount = LodgingAccount | null | undefined

/** Writes the name, id, photo and address of the account on the property; empty where the account says nothing. */
export const lodgingDress = (property: LodgingProperty, account: OptionalLodgingAccount): void => {
    Object.assign(property, {
        propertyName: account?.name ?? "",
        propertyId: account?.fields.propertyId ?? "",
        propertyLogo: account?.logo ?? null,
        propertyAddress: account?.address ?? "",
    })
}
