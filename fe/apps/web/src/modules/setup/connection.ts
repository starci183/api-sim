/** The connection one vendor's call names. */
export interface VendorConnection {
    readonly shop: string | undefined
    readonly account: string | undefined
}

/** The shop, and at SePay the bank account too; every other vendor keeps one connection a shop. */
export const connectionOf = (
    vendor: string,
    shop: string | undefined,
    account: string | undefined,
): VendorConnection => ({ shop, account: vendor === "sepay" ? account : undefined })
