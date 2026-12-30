/** The shop a permission is given for. */
export interface SapoAccount {
    /** Its number. */
    readonly id: string
    /** Its name. */
    readonly name: string
}

/** Who a shop sells to, as `customers.json` shows them. Field names are Sapo's. */
export interface SapoCustomer {
    /** The number of the customer. */
    readonly id: number
    /** The given name. */
    first_name: string
    /** The family and middle names. */
    last_name: string
    /** At `example.test`, or empty. */
    email: string
    /** An invented number, or empty. */
    phone: string
    /** `disabled` for one without an account on the web shop. */
    state: string
    /** How many orders were placed. */
    orders_count: number
    /** The value of the orders, as text. */
    total_spent: string
    /** The newest order. */
    last_order_id: number | null
    /** Its name. */
    last_order_name: string | null
    /** The shop's own note. */
    note: string | null
    /** Comma separated. */
    tags: string
    /** Not kept by the simulator. */
    gender: string | null
    /** Not kept by the simulator. */
    dob: string | null
    /** Whether marketing mail is wanted. */
    accepts_marketing: boolean
    /** Whether the address was confirmed. */
    verified_email: boolean
    /** The instant it was made. */
    readonly created_on: string
    /** The instant of the last change. */
    modified_on: string
    /** Not kept by the simulator. */
    readonly addresses: ReadonlyArray<never>
    /** Not kept by the simulator. */
    readonly default_address: null
}

/** One form of a product that can be bought. */
export interface SapoVariant {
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
    /** As text with two decimals. */
    price: string
    /** The crossed-out price, or null. */
    readonly compare_at_price: string | null
    /** The stock code. */
    readonly sku: string
    /** Unused. */
    readonly barcode: null
    /** Its place in the list. */
    readonly position: number
    /** Its weight in grams. */
    readonly grams: number
    /** Its weight in `weight_unit`. */
    readonly weight: number
    /** `kg`. */
    readonly weight_unit: string
    /** What is left. */
    inventory_quantity: number
    /** Who keeps the count. */
    readonly inventory_management: string
    /** What happens when none is left. */
    readonly inventory_policy: string
    /** Whether it is sent. */
    readonly requires_shipping: boolean
    /** Unused. */
    readonly image_id: null
    /** When it was made. */
    readonly created_on: string
    /** When it changed. */
    modified_on: string
}

/** A choice a product is sold by. */
export interface SapoOption {
    /** The number of the option. */
    readonly id: number
    /** Its product. */
    readonly product_id: number
    /** Its name. */
    readonly name: string
    /** Its place. */
    readonly position: number
    /** The values there are. */
    readonly values: ReadonlyArray<string>
}

/** A product; Sapo calls its title `name`. */
export interface SapoProduct {
    /** The number. */
    readonly id: number
    /** The title. */
    name: string
    /** Its name in addresses. */
    readonly alias: string
    /** The description in HTML. */
    readonly content: string
    /** The short description. */
    readonly summary: string
    /** Who makes it. */
    readonly vendor: string
    /** What kind it is. */
    readonly product_type: string
    /** Comma separated. */
    readonly tags: string
    /** When it was made. */
    readonly created_on: string
    /** When it changed. */
    modified_on: string
    /** When it was published. */
    readonly published_on: string
    /** Its forms. */
    readonly variants: Array<SapoVariant>
    /** Its options. */
    readonly options: ReadonlyArray<SapoOption>
    /** Unused. */
    readonly images: ReadonlyArray<never>
    /** Unused. */
    readonly image: null
}

/** One line of an order. */
export interface SapoLine {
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
    /** The price of one, as text. */
    readonly price: string
    /** Weight in grams. */
    readonly grams: number
    /** Money taken off, as text. */
    readonly total_discount: string
    /** `fulfilled` once sent. */
    fulfillment_status: string | null
}

/** Where an order is sent. */
export interface SapoAddress {
    /** The receiver. */
    readonly name: string
    /** The street. */
    readonly address1: string
    /** The province. */
    readonly province: string
    /** Always VN. */
    readonly country_code: string
    /** The receiver's number. */
    readonly phone: string
}

/** The customer as an order carries them. */
export interface SapoOrderCustomer {
    /** The number. */
    readonly id: number
    /** The given name. */
    readonly first_name: string
    /** The other names. */
    readonly last_name: string
    /** The address. */
    readonly email: string
}

/** A shipping fee. */
export interface SapoShipping {
    /** The code. */
    readonly code: string
    /** The words. */
    readonly title: string
    /** Whole VND; Sapo's example writes this one as a number. */
    readonly price: number
    /** Where it came from. */
    readonly source: string
}

/** One parcel of an order. */
export interface SapoFulfillment {
    /** The number. */
    readonly id: number
    /** Its order. */
    readonly order_id: number
    /** Always `success`. */
    readonly status: string
    /** When. */
    readonly created_on: string
}

/** An order as `orders.json` shows it. */
export interface SapoOrder {
    /** The number of the order. */
    readonly id: number
    /** The running number in the shop. */
    readonly number: number
    /** The same plus 1000. */
    readonly order_number: number
    /** `#` and the order number. */
    readonly name: string
    /** An opaque word. */
    readonly token: string
    /** When it was placed. */
    readonly created_on: string
    /** When it changed. */
    modified_on: string
    /** When it was processed. */
    readonly processed_on: string
    /** When it was closed. */
    closed_on: string | null
    /** When it was cancelled. */
    cancelled_on: string | null
    /** Why. */
    cancel_reason: string | null
    /** `open`, `closed` or `cancelled`. */
    status: string
    /** `pending`, `paid`, `refunded`. */
    financial_status: string
    /** Null until sent, then `fulfilled`. */
    fulfillment_status: string | null
    /** Whether the shop confirmed it. */
    confirmed: boolean
    /** `web` or `pos`. */
    readonly source_name: string
    /** Not kept. */
    readonly location_id: null
    /** Not kept. */
    readonly user_id: null
    /** Always VND. */
    readonly currency: string
    /** How it is paid. */
    readonly gateway: string
    /** The same, in a list. */
    readonly payment_gateway_names: ReadonlyArray<string>
    /** The customer's address, or empty. */
    readonly email: string
    /** The shop's note. */
    note: string | null
    /** Comma separated. */
    readonly tags: string
    /** Never true: the simulator is the whole shop. */
    readonly test: boolean
    /** The lines together. */
    readonly total_line_items_price: string
    /** Money taken off. */
    readonly total_discounts: string
    /** Goods without shipping. */
    readonly subtotal_price: string
    /** Tax. */
    readonly total_tax: string
    /** What is to be paid. */
    readonly total_price: string
    /** Whether prices hold tax. */
    readonly taxes_included: boolean
    /** Weight in grams. */
    readonly total_weight: number
    /** Absent at a counter sale without a customer. */
    readonly customer: SapoOrderCustomer | null
    /** Absent at a counter sale. */
    readonly shipping_address: SapoAddress | null
    /** What shipping costs. */
    readonly shipping_lines: ReadonlyArray<SapoShipping>
    /** What was sold. */
    readonly line_items: ReadonlyArray<SapoLine>
    /** What was sent. */
    fulfillments: Array<SapoFulfillment>
    /** Unused. */
    readonly refunds: ReadonlyArray<never>
}

/** One money movement of an order. */
export interface SapoTransaction {
    /** The number. */
    readonly id: number
    /** Its order. */
    readonly order_id: number
    /** As text with two decimals. */
    readonly amount: string
    /** `capture`. */
    readonly kind: string
    /** `success`. */
    readonly status: string
    /** How it was paid. */
    readonly gateway: string
    /** Always VND. */
    readonly currency: string
    /** When. */
    readonly created_on: string
    /** Where the order came from. */
    readonly source_name: string
}

/** A webhook an app made through the API. */
export interface SapoWebhook {
    /** The number. */
    readonly id: number
    /** Which event. */
    topic: string
    /** Where it goes. */
    address: string
    /** Only `json`. */
    readonly format: string
    /** When it was made. */
    readonly created_on: string
    /** When it changed. */
    modified_on: string
    /** Whose secret signs it: the private app's or the OAuth app's. */
    readonly owner: "private" | "app"
}

/** A permission page an app opened and nobody answered. */
export interface SapoSignInRequest {
    /** The client id the app asked with. */
    readonly clientId: string
    /** When the page was opened. */
    readonly at: string
    /** The id of the page. */
    readonly id: string
    /** Where the answer goes. */
    readonly redirectUri: string
    /** What the app asks for. */
    readonly scopes: ReadonlyArray<string>
    /** The base address of the shop, which goes back as `store`. */
    readonly store: string
}

/** A code of the permission page, good once. */
export interface SapoCode {
    /** The code. */
    readonly code: string
    /** What was allowed. */
    readonly scopes: ReadonlyArray<string>
    /** When it ends. */
    readonly expiresAt: string
}

/** A permanent token given to an app. */
export interface SapoGrant {
    /** The token. */
    readonly token: string
    /** What it may do. */
    readonly scopes: ReadonlyArray<string>
}

/** The data of one shop at Sapo. */
export interface SapoStore {
    /** The shop\'s domain at Sapo, as the account says it. */
    domain: string
    /** The id of the shop\'s logo at this vendor, or null. */
    logo: string | null
    /** The phone the account shows; empty for none. */
    phone: string
    /** The number of the shop. */
    storeId: number
    /** Its name. */
    name: string
    /** Its key in a base address. */
    alias: string
    /** Pages waiting for an answer. */
    signInRequests: Array<SapoSignInRequest>
    /** The shop the permission page names. */
    account: SapoAccount
    /** Codes not traded yet. */
    codes: Array<SapoCode>
    /** Tokens of connected apps. */
    grants: Array<SapoGrant>
    /** Webhooks made by calls. */
    webhooks: Array<SapoWebhook>
    /** The customers. */
    customers: Array<SapoCustomer>
    /** The products. */
    products: Array<SapoProduct>
    /** The orders, oldest first. */
    orders: Array<SapoOrder>
    /** The money movements. */
    transactions: Array<SapoTransaction>
}
