import type { SimulationAccountForm } from "@modules/platform/simulation-vendor"
/** The shop the simulator starts with; its numbers are fixed, those of another shop are made from its id. */
export const SAPO_SAMPLE_SHOP = "tiem-mau"

/** The number of the sample shop. */
export const SAPO_STORE_ID = 300_000_001

/** The first numbers of each kind of record at the sample shop. */
export const SAPO_IDS = {
    customer: 207_000_000,
    product: 632_000_000,
    variant: 808_000_000,
    option: 594_000_000,
    order: 450_000_000,
    line: 466_000_000,
    transaction: 990_000_000,
    fulfillment: 260_000_000,
    webhook: 9_000_000,
}

/** The first running number of an order; its shown number is this plus 1000. */
export const SAPO_FIRST_NUMBER = 100

/** How one sample product is sold. */
export interface SapoProductTemplate {
    /** The message key of its name. */
    readonly name: string
    /** Its name in addresses. */
    readonly alias: string
    /** Each variant: the message key of its name, its stock code, its price and how many are left. */
    readonly variants: ReadonlyArray<readonly [string, string, number, number]>
}

/** What every shop sells: a shop without products could sell nothing. */
export const SAPO_PRODUCTS: ReadonlyArray<SapoProductTemplate> = [
    {
        name: "seed.cup",
        alias: "coc-su-moc",
        variants: [
            ["seed.cupBlue", "COC-X", 150_000, 24],
            ["seed.cupWhite", "COC-T", 140_000, 18],
        ],
    },
    {
        name: "seed.basket",
        alias: "gio-may-dan-tay",
        variants: [["seed.basketSmall", "GIO-N", 320_000, 9]],
    },
]

/** What sending an order of the web shop costs. */
export const SAPO_SHIPPING_FEE = 20_000

/** The topics a webhook may name, as the vendor's page lists them. */
export const SAPO_TOPICS: ReadonlyArray<string> = [
    "orders/create",
    "orders/delete",
    "orders/updated",
    "orders/paid",
    "orders/cancelled",
    "orders/fulfilled",
    "orders/partially_fulfilled",
    "order_transactions/create",
    "carts/create",
    "carts/update",
    "refunds/create",
    "products/create",
    "products/update",
    "products/delete",
    "collections/create",
    "collections/update",
    "collections/delete",
    "customers/create",
    "customers/enable",
    "customers/disable",
    "customers/update",
    "customers/delete",
    "fulfillments/create",
    "fulfillments/update",
    "store/update",
    "app/uninstalled",
    "customer_groups/delete",
]

const SAPO_DOMAIN = "mysapo.net"

/** What Sapo shows of a shop, and the address it calls the shop by. */
export const SAPO_ACCOUNT: SimulationAccountForm = {
    shows: ["logo", "phone"],
    fields: [
        {
            key: "shopDomain",
            pattern: /^[a-z0-9][a-z0-9-]{0,58}\.mysapo\.net$/,
            refusal: "A shop domain looks like ten-shop.mysapo.net.",
            initial: `tiem-mau.${SAPO_DOMAIN}`,
            initialElsewhere: (shopId) => `${shopId}.${SAPO_DOMAIN}`,
            identity: true,
        },
    ],
}
