/** The shop a permission is given for. */
export interface HaravanAccount {
    /** Its number. */
    readonly id: string
    /** Its name. */
    readonly name: string
}

/** Who a shop sells to, as `customers.json` shows them. Field names are Haravan's. */
export interface HaravanCustomer {
    /** The number of the customer. */
    readonly id: number
    /** The given name. */
    first_name: string
    /** The family and middle names. */
    last_name: string
    /** At `example.test`. */
    email: string
    /** An invented number. */
    phone: string
    /** `Disabled` for one without an account on the web shop. */
    state: string
    /** How many orders were placed. */
    orders_count: number
    /** The value of the orders, whole VND. */
    total_spent: number
    /** The value of the paid orders. */
    total_paid: number
    /** The newest order. */
    last_order_id: number | null
    /** Its name. */
    last_order_name: string | null
    /** Its time. */
    last_order_date: string | null
    /** The shop's own note. */
    note: string | null
    /** Comma separated. */
    tags: string | null
    /** Whether marketing mail is wanted. */
    accepts_marketing: boolean
    /** Whether the address was confirmed. */
    verified_email: boolean
    /** Not kept by the simulator. */
    birthday: string | null
    /** Not kept by the simulator. */
    gender: string | null
    /** The ISO instant. */
    readonly created_at: string
    /** The ISO instant of the last change. */
    updated_at: string
    /** Not kept by the simulator. */
    addresses: Array<never>
    /** Not kept by the simulator. */
    default_address: null
}

/** One form of a product that can be bought. */
export interface HaravanVariant {
    /** The number of the variant. */
    readonly id: number
    /** Its product. */
    readonly product_id: number
    /** What it is called within the product. */
    readonly title: string
    /** The value of the first option. */
    readonly option1: string
    /** Unused. */
    readonly option2: null
    /** Unused. */
    readonly option3: null
    /** The stock code. */
    readonly sku: string
    /** Unused. */
    readonly barcode: null
    /** Whole VND. */
    price: number
    /** The crossed-out price, or null. */
    readonly compare_at_price: number | null
    /** What is left. */
    inventory_quantity: number
    /** Who keeps the count. */
    readonly inventory_management: string
    /** What happens when none is left. */
    readonly inventory_policy: string
    /** Its place in the list. */
    readonly position: number
    /** Whether it is sent. */
    readonly requires_shipping: boolean
    /** Whether tax applies. */
    readonly taxable: boolean
    /** Its weight. */
    readonly grams: number
}

/** A choice a product is sold by. */
export interface HaravanOption {
    /** The number of the option. */
    readonly id: number
    /** Its name. */
    readonly name: string
    /** Its place. */
    readonly position: number
    /** Its product. */
    readonly product_id: number
}

/** A product as `products.json` shows it. */
export interface HaravanProduct {
    /** The number of the product. */
    readonly id: number
    /** Its name. */
    title: string
    /** Its name in addresses. */
    readonly handle: string
    /** The description in HTML. */
    readonly body_html: string
    /** Who makes it. */
    readonly vendor: string
    /** What kind it is. */
    readonly product_type: string
    /** Comma separated. */
    readonly tags: string | null
    /** Where it is shown. */
    readonly published_scope: string
    /** The ISO instant it was published. */
    readonly published_at: string
    /** The ISO instant it was made. */
    readonly created_at: string
    /** The ISO instant of the last change. */
    updated_at: string
    /** Its options. */
    readonly options: ReadonlyArray<HaravanOption>
    /** Unused. */
    readonly images: ReadonlyArray<never>
    /** Its forms. */
    readonly variants: Array<HaravanVariant>
}

/** One line of an order. */
export interface HaravanLine {
    /** The number of the line. */
    readonly id: number
    /** The product sold. */
    readonly product_id: number
    /** The variant sold. */
    readonly variant_id: number
    /** The product's name. */
    readonly title: string
    /** The variant's name. */
    readonly variant_title: string
    /** Both together. */
    readonly name: string
    /** The stock code. */
    readonly sku: string
    /** How many. */
    readonly quantity: number
    /** The price of one. */
    readonly price: number
    /** Money taken off. */
    readonly total_discount: number
}

/** One money movement of an order. */
export interface HaravanTransaction {
    /** The number. */
    readonly id: number
    /** Its order. */
    readonly order_id: number
    /** `pending`, `capture` or `void`. */
    readonly kind: string
    /** How it is paid. */
    readonly gateway: string
    /** Whole VND. */
    readonly amount: number
    /** Always VND. */
    readonly currency: string
    /** The ISO instant. */
    readonly created_at: string
}

/** Where an order is sent. */
export interface HaravanAddress {
    /** The receiver. */
    readonly name: string
    /** The street. */
    readonly address1: string
    /** The province. */
    readonly province: string
    /** The province code. */
    readonly province_code: string
    /** Always VN. */
    readonly country_code: string
    /** The receiver's number. */
    readonly phone: string
}

/** The customer as an order carries them. */
export interface HaravanOrderCustomer {
    /** The number. */
    readonly id: number
    /** The given name. */
    readonly first_name: string
    /** The other names. */
    readonly last_name: string
    /** The number. */
    readonly phone: string
    /** The address. */
    readonly email: string
    /** How many orders. */
    readonly orders_count: number
}

/** A shipping fee. */
export interface HaravanShipping {
    /** The code. */
    readonly code: string
    /** The words. */
    readonly title: string
    /** Whole VND. */
    readonly price: number
}

/** An order as `orders.json` shows it. */
export interface HaravanOrder {
    /** The number. */
    readonly id: number
    /** The same number. */
    readonly number: number
    /** The shop's own name of it, as `#100101`. */
    readonly name: string
    /** The same. */
    readonly order_number: string
    /** The ISO instant it was placed. */
    readonly created_at: string
    /** The ISO instant of the last change. */
    updated_at: string
    /** When the shop confirmed it. */
    confirmed_at: string | null
    /** When it was closed. */
    closed_at: string | null
    /** When it was cancelled. */
    cancelled_at: string | null
    /** Why. */
    cancel_reason: string | null
    /** `pending`, `paid`, `refunded`. */
    financial_status: string
    /** `notfulfilled` or `fulfilled`. */
    fulfillment_status: string
    /** `unconfirmed` or `confirmed`. */
    confirmed_status: string
    /** `unclosed` or `closed`. */
    closed_status: string
    /** `uncancelled` or `cancelled`. */
    cancelled_status: string
    /** `web` or `pos`. */
    readonly source: string
    /** The same. */
    readonly source_name: string
    /** Always VND. */
    readonly currency: string
    /** How it is paid. */
    readonly gateway: string
    /** The customer's address, or empty. */
    readonly email: string
    /** The same. */
    readonly contact_email: string
    /** Goods without shipping. */
    readonly subtotal_price: number
    /** The lines together. */
    readonly total_line_items_price: number
    /** Money taken off. */
    readonly total_discounts: number
    /** What is to be paid. */
    readonly total_price: number
    /** Tax. */
    readonly total_tax: number
    /** Whether prices hold tax. */
    readonly taxes_included: boolean
    /** The shop's note. */
    note: string | null
    /** Comma separated. */
    tags: string | null
    /** Where it is sold from. */
    readonly location_id: number
    /** Who sold it, 0 when nobody did. */
    readonly user_id: number
    /** Absent at a counter sale without a customer. */
    readonly customer: HaravanOrderCustomer | null
    /** Absent at a counter sale. */
    readonly shipping_address: HaravanAddress | null
    /** What was sold. */
    readonly line_items: ReadonlyArray<HaravanLine>
    /** What shipping costs. */
    readonly shipping_lines: ReadonlyArray<HaravanShipping>
    /** Money movements. */
    transactions: Array<HaravanTransaction>
    /** What was sent. */
    fulfillments: Array<HaravanFulfillment>
    /** Unused. */
    readonly refunds: ReadonlyArray<never>
}

/** One parcel of an order. */
export interface HaravanFulfillment {
    /** The number. */
    readonly id: number
    /** Its order. */
    readonly order_id: number
    /** Always `success`. */
    readonly status: string
    /** The ISO instant. */
    readonly created_at: string
}

/** A permission page an app opened and nobody answered. */
export interface HaravanSignInRequest {
    /** The client id the app asked with. */
    readonly clientId: string
    /** When the page was opened. */
    readonly at: string
    /** The id of the page. */
    readonly id: string
    /** Where the answer goes. */
    readonly redirectUri: string
    /** The app's own value, given back. */
    readonly state: string | null
    /** What the app asks for. */
    readonly scopes: ReadonlyArray<string>
    /** `query` or `form_post`. */
    readonly responseMode: string
}

/** A code of the permission page, good once. */
export interface HaravanCode {
    /** The code. */
    readonly code: string
    /** The address it was asked with. */
    readonly redirectUri: string
    /** What was allowed. */
    readonly scopes: ReadonlyArray<string>
    /** Who allowed it: the person at the screen. */
    readonly expiresAt: string
}

/** A token given out over OAuth. */
export interface HaravanGrant {
    /** The access token. */
    readonly token: string
    /** The refresh token, only with `offline_access`. */
    readonly refresh: string | null
    /** What it may do. */
    readonly scopes: ReadonlyArray<string>
    /** When the access token ends. */
    expiresAt: string
}

/** The leaky bucket of the shop: how full it was at a moment. */
export interface HaravanBucket {
    /** Calls in it. */
    level: number
    /** When that was, in simulated milliseconds. */
    at: number
}

/** The data of one shop at Haravan. */
export interface HaravanStore {
    /** The id of the shop\'s logo at this vendor, or null. */
    logo: string | null
    /** The phone the account shows; empty for none. */
    phone: string
    /** The number of the shop, `org_id` in notices. */
    orgId: number
    /** The name of the shop. */
    name: string
    /** Its address on the web shop. */
    domain: string
    /** The rate limit. */
    bucket: HaravanBucket
    /** Pages waiting for an answer. */
    signInRequests: Array<HaravanSignInRequest>
    /** The shop the permission page names. */
    account: HaravanAccount
    /** Codes not traded yet. */
    codes: Array<HaravanCode>
    /** Tokens of connected apps. */
    grants: Array<HaravanGrant>
    /** Set while an app has subscribed: notices are then signed with the app secret. */
    subscription: string | null
    /** The customers. */
    customers: Array<HaravanCustomer>
    /** The products. */
    products: Array<HaravanProduct>
    /** The orders, oldest first. */
    orders: Array<HaravanOrder>
}
