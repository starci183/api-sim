/** One line of an order. */
export interface HaravanStateLine {
    readonly title: string
    readonly variant_title: string
    readonly sku: string
    readonly quantity: number
    readonly price: number
}

/** Who an order is for. */
export interface HaravanStatePerson {
    readonly id: number
    readonly first_name: string
    readonly last_name: string
    readonly phone: string
    readonly email: string
}

/** What a shop charges to send an order. */
export interface HaravanStateShipping {
    readonly price: number
}

/** One order as the Haravan screens read it. */
export interface HaravanStateOrder {
    readonly id: number
    readonly name: string
    readonly created_at: string
    readonly cancelled_at: string | null
    readonly confirmed_at: string | null
    readonly financial_status: string
    readonly fulfillment_status: string
    readonly source_name: string
    readonly total_price: number
    readonly note: string | null
    readonly customer: HaravanStatePerson | null
    readonly line_items: ReadonlyArray<HaravanStateLine>
    /** What the shop charges to send it; none for a counter sale. */
    readonly shipping_lines: ReadonlyArray<HaravanStateShipping>
}

/** One customer with what the shop counted. */
export interface HaravanStateCustomer extends HaravanStatePerson {
    readonly orders_count: number
    readonly total_spent: number
    readonly note: string | null
}

/** One form of a product that can be bought. */
export interface HaravanStateVariant {
    readonly id: number
    readonly title: string
    readonly sku: string
    readonly price: number
    readonly inventory_quantity: number
}

/** One product and its variants. */
export interface HaravanStateProduct {
    readonly id: number
    readonly title: string
    readonly variants: ReadonlyArray<HaravanStateVariant>
}

/** The store of one shop. */
export interface HaravanStateData {
    readonly name: string
    readonly logo: string | null
    readonly domain: string
    readonly customers: ReadonlyArray<HaravanStateCustomer>
    readonly products: ReadonlyArray<HaravanStateProduct>
    readonly orders: ReadonlyArray<HaravanStateOrder>
}
