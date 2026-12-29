/** The shop the simulator starts with; its numbers are fixed, those of another shop are made from its id. */
export const HARAVAN_SAMPLE_SHOP = "tiem-mau"

/** The number of the sample shop, `org_id` in its notices. */
export const HARAVAN_ORG_ID = 200_000_001

/** The first numbers of each kind of record at the sample shop. */
export const HARAVAN_IDS = {
    customer: 1_100_000_000,
    product: 1_000_000_000,
    variant: 1_200_000_000,
    option: 2_400_000_000,
    order: 1_900_000_000,
    line: 2_100_000_000,
    transaction: 1_700_000_000,
    fulfillment: 1_600_000_000,
    orderName: 100_000,
}

/** The stock location every order is sold from. */
export const HARAVAN_LOCATION_ID = 700_001

/** How one sample product is sold. */
export interface HaravanProductTemplate {
    /** The message key of its name. */
    readonly title: string
    /** Its name in addresses. */
    readonly handle: string
    /** Each variant: the message key of its name, its stock code, its price and how many are left. */
    readonly variants: ReadonlyArray<readonly [string, string, number, number]>
}

/** What every shop sells: a shop without products could sell nothing. */
export const HARAVAN_PRODUCTS: ReadonlyArray<HaravanProductTemplate> = [
    {
        title: "seed.cup",
        handle: "coc-su-moc",
        variants: [
            ["seed.cupBlue", "COC-X", 150_000, 24],
            ["seed.cupWhite", "COC-T", 140_000, 18],
        ],
    },
    {
        title: "seed.basket",
        handle: "gio-may-dan-tay",
        variants: [["seed.basketSmall", "GIO-N", 320_000, 9]],
    },
]

/** What sending an order of the web shop costs. */
export const HARAVAN_SHIPPING_FEE = 20_000
