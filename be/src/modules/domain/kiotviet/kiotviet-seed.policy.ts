/** The invented store a connection starts with. */
import { numberFrom } from "@modules/platform/primitives"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import type { KiotVietProduct, KiotVietStore } from "./kiotviet.contracts"
import { kiotvietWords as words } from "./kiotviet-words.policy"

type Opening = Parameters<SimulationVendor["seed"]>[1]

/** The built-in shop, whose ids stay the fixed ones. */
export const KIOTVIET_SAMPLE_SHOP = "tiem-mau"
const SAMPLE_RETAILER = 700_123
const RETAILER_DIGITS = 6

const DAY_MS = 86_400_000
const HOUR_MS = 3_600_000

/** What differs from one good of the sample to the next. */
interface Good {
    readonly id: string
    readonly code: string
    readonly key: string
    readonly unit: string
    readonly categoryId: string
    readonly basePrice: number
    readonly onHand: number
}

const GOODS: ReadonlyArray<Good> = [
    {
        id: "5200001",
        code: "SP000001",
        key: "seed.productTea",
        unit: "seed.productTeaUnit",
        categoryId: "310001",
        basePrice: 90_000,
        onHand: 34,
    },
    {
        id: "5200002",
        code: "SP000002",
        key: "seed.productBasket",
        unit: "seed.productBasketUnit",
        categoryId: "310002",
        basePrice: 150_000,
        onHand: 12,
    },
    {
        id: "5200003",
        code: "SP000003",
        key: "seed.productCup",
        unit: "seed.productBasketUnit",
        categoryId: "310002",
        basePrice: 65_000,
        onHand: 40,
    },
]

const product = ({ key, unit, onHand, ...good }: Good, at: string): KiotVietProduct => ({
    ...good,
    barCode: `893000000${good.id.slice(-4)}`,
    name: words(key),
    unit: words(unit),
    weight: 200,
    stock: [{ branchId: "41001", onHand, reserved: 0, cost: Math.round(good.basePrice * 0.6) }],
    createdDate: at,
    modifiedDate: at,
})

/** Branches, staff and goods: what a store needs before it can sell anything. */
const furnished = (retailerId: number, now: Date): KiotVietStore => {
    const at = new Date(now.getTime() - 300 * DAY_MS).toISOString()
    return {
        front: { name: "", logo: null, retailer: "", branch: "" },
        retailerId,
        tokens: [],
        reads: { since: now.toISOString(), count: 0 },
        branches: [
            {
                id: "41001",
                code: "CN01",
                name: words("seed.branchMain"),
                phone: "0900000101",
                email: "caugiay@example.test",
                address: words("seed.addressMain"),
                status: 1,
                createdDate: at,
            },
        ],
        users: [
            { id: "8001", userName: "thungan", name: words("seed.staffOne"), phone: "0900000111", createdDate: at },
        ],
        bankAccounts: [{ id: "4001", bankName: words("seed.bank"), accountNumber: "0000111122", createdDate: at }],
        categories: [
            { id: "310001", name: words("seed.categoryDrink") },
            { id: "310002", name: words("seed.categoryCraft") },
        ],
        groups: [],
        customers: [],
        products: GOODS.map((good) => product(good, at)),
        invoices: [],
        orders: [],
        removedCustomerIds: [],
        webhooks: [],
    }
}

/** The open order holds one of the second good. */
const reserveTheOrder = (store: KiotVietStore): void => {
    const stock = store.products[1]?.stock[0]
    if (stock) stock.reserved = 1
}

/** The sample adds a second branch, two customers, one sale and one open order. */
const sample = (store: KiotVietStore, now: Date): KiotVietStore => {
    const hour = new Date(now.getTime() - HOUR_MS).toISOString()
    const month = new Date(now.getTime() - 30 * DAY_MS).toISOString()
    store.branches.push({
        id: "41002",
        code: "CN02",
        name: words("seed.branchSecond"),
        phone: "0900000102",
        email: "dongda@example.test",
        address: words("seed.addressSecond"),
        status: 1,
        createdDate: month,
    })
    store.users.push({
        id: "8002",
        userName: "banhang",
        name: words("seed.staffTwo"),
        phone: "0900000112",
        createdDate: month,
    })
    store.groups.push({ id: "2001", name: words("seed.group"), createdDate: month })
    const customer = (id: string, code: string, key: string, phone: string, email: string) => ({
        id,
        code,
        name: words(key),
        gender: false,
        birthDate: null,
        contactNumber: phone,
        address: words("seed.customerAddress"),
        locationName: words("seed.location"),
        wardName: words("seed.ward"),
        email,
        comments: words("seed.customerNote"),
        type: 0 as const,
        organization: null,
        taxCode: null,
        groupIds: ["2001"],
        createdDate: month,
        modifiedDate: hour,
    })
    store.customers.push(
        customer("9100001", "KH000001", "seed.customerOne", "0900000202", "mau.tran@example.test"),
        customer("9100002", "KH000002", "seed.customerTwo", "0900000203", "thu.nguyen@example.test"),
    )
    const sale = {
        branchId: "41001",
        soldById: "8001",
        discount: 0,
        purchaseDate: hour,
        createdDate: hour,
        modifiedDate: hour,
    }
    store.invoices.push({
        ...sale,
        id: "6300001",
        code: "HD000001",
        summary: `HD000001 · ${words("seed.customerOne")}`,
        customerId: "9100001",
        status: 1,
        orderId: null,
        description: "",
        lines: [{ productId: "5200001", quantity: 2, price: 90_000, discount: 0, note: null }],
        payments: [
            { id: "7400001", code: "TTHD000001", amount: 180_000, method: "Cash", accountId: null, transDate: hour },
        ],
    })
    store.orders.push({
        ...sale,
        id: "6500001",
        code: "DH000001",
        summary: `DH000001 · ${words("seed.customerTwo")}`,
        customerId: "9100002",
        status: 1,
        description: words("seed.orderNote"),
        totalPayment: 0,
        lines: [{ productId: "5200002", quantity: 1, price: 150_000, discount: 0, note: null }],
    })
    reserveTheOrder(store)
    return store
}

/** The store of one shop: the sample with its history, or, for a shop from a file, one with goods and nothing sold. */
export const kiotvietSeed = (now: Date, { shop, content }: Opening): KiotVietStore => {
    const retailerId =
        shop.id === KIOTVIET_SAMPLE_SHOP
            ? SAMPLE_RETAILER
            : Number(`7${numberFrom(RETAILER_DIGITS, shop.id, "kiotviet")}`)
    const store = furnished(retailerId, now)
    // the sequences of the engine start after the first ids of each kind, so the sample's ids are never given again
    return content === "sample" ? sample(store, now) : store
}
