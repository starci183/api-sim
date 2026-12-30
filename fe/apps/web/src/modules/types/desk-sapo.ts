/** One line of an order. */
export interface SapoStateLine {
    readonly title: string
    readonly variant_title: string
    readonly sku: string
    readonly quantity: number
    readonly price: string
}

/** Who an order is for. */
export interface SapoStatePerson {
    readonly id: number
    readonly first_name: string
    readonly last_name: string
    readonly email: string
}

/** What a shop charges to send an order. */
export interface SapoStateShipping {
    readonly price: number
}

/** One order as the Sapo screens read it. */
export interface SapoStateOrder {
    readonly id: number
    readonly name: string
    readonly created_on: string
    readonly cancelled_on: string | null
    readonly confirmed: boolean
    readonly financial_status: string
    readonly fulfillment_status: string | null
    readonly source_name: string
    readonly total_price: string
    readonly note: string | null
    readonly customer: SapoStatePerson | null
    readonly line_items: ReadonlyArray<SapoStateLine>
    /** What the shop charges to send it; none for a counter sale. */
    readonly shipping_lines: ReadonlyArray<SapoStateShipping>
}

/** One customer with what the shop counted. */
export interface SapoStateCustomer extends SapoStatePerson {
    readonly phone: string
    readonly orders_count: number
    readonly total_spent: string
    readonly note: string | null
}

/** One form of a product that can be bought. */
export interface SapoStateVariant {
    readonly id: number
    readonly title: string
    readonly sku: string
    readonly price: string
    readonly inventory_quantity: number
}

/** One product and its variants. */
export interface SapoStateProduct {
    readonly id: number
    readonly name: string
    readonly variants: ReadonlyArray<SapoStateVariant>
}

/** The store of one shop. */
export interface SapoStateData {
    readonly name: string
    readonly logo: string | null
    readonly domain: string
    readonly customers: ReadonlyArray<SapoStateCustomer>
    readonly products: ReadonlyArray<SapoStateProduct>
    readonly orders: ReadonlyArray<SapoStateOrder>
}
