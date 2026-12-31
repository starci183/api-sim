import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import type { MisaEntry, MisaStore } from "./misa.contracts"
import { MISA_MESSAGES } from "./messages/misa.messages"
import { misaGuid } from "./misa-format.policy"

type Opening = Parameters<SimulationVendor["seed"]>[1]

const DAY_MS = 86_400_000

const words = (key: string): string => MISA_MESSAGES.vi[`seed.${key}`] ?? ""

/** What every seeded record of one shop shares. */
interface Seeding {
    readonly id: (key: string) => string
    readonly at: string
    readonly branchId: string
}

/** What tells one party or item from another. */
interface Named {
    readonly key: string
    readonly code: string
    readonly word: string
}

const entry = (seeding: Seeding, key: string, name: string, data: Record<string, unknown>): MisaEntry => ({
    id: seeding.id(key),
    name,
    modifiedAt: seeding.at,
    data,
})

const party = (seeding: Seeding, { key, code, word }: Named, type: 0 | 1, isVendor: boolean): MisaEntry =>
    entry(seeding, key, words(word), {
        account_object_id: seeding.id(key),
        account_object_code: code,
        account_object_name: words(word),
        account_object_type: type,
        is_customer: !isVendor,
        is_vendor: isVendor,
        is_employee: false,
        inactive: false,
        branch_id: seeding.branchId,
        address: words("address"),
        mobile: "0900000007",
    })

const item = (seeding: Seeding, { key, code, word }: Named, price: number): MisaEntry => {
    const isService = key === "service"
    return entry(seeding, key, words(word), {
        inventory_item_id: seeding.id(key),
        inventory_item_code: code,
        inventory_item_name: words(word),
        inventory_item_type: isService ? 2 : 0,
        unit_id: seeding.id(isService ? "time" : "piece"),
        unit_name: words(isService ? "unitTime" : "unitPiece"),
        sale_price1: price,
        unit_price: price,
        tax_rate: 10,
        inactive: false,
        branch_id: seeding.branchId,
    })
}

/** The accounts of the common Vietnamese chart a receipt or a debt is booked on; a longer number lies under the shorter one it begins with. */
const CHART: ReadonlyArray<string> = [
    "111",
    "1111",
    "112",
    "1121",
    "1122",
    "131",
    "133",
    "331",
    "333",
    "3331",
    "511",
    "5111",
    "5113",
    "711",
]

const account = (seeding: Seeding, number: string): MisaEntry => {
    const parent = CHART.find((other) => other !== number && number.startsWith(other))
    const name = words(`account.${number}`)
    return entry(seeding, `account-${number}`, name, {
        account_id: seeding.id(`account-${number}`),
        account_number: number,
        account_name: name,
        parent_id: parent === undefined ? null : seeding.id(`account-${parent}`),
    })
}

const bankAccount = (seeding: Seeding, { key, code, word }: Named, holder: string): MisaEntry =>
    entry(seeding, key, words(word), {
        bank_account_id: seeding.id(key),
        bank_account_number: code,
        account_holder: holder,
        bank_name: words(word),
        bank_branch_name: words("bankBranch"),
        branch_id: seeding.branchId,
        inactive: false,
    })

const catalogues = (seeding: Seeding, branchName: string): MisaStore["others"] => {
    const unit = (key: string, word: string): MisaEntry =>
        entry(seeding, key, words(word), { unit_id: seeding.id(key), unit_name: words(word) })
    return {
        "3": [
            entry(seeding, "warehouse", words("warehouse"), {
                stock_id: seeding.id("warehouse"),
                stock_code: "KHO",
                stock_name: words("warehouse"),
            }),
        ],
        "4": [unit("piece", "unitPiece"), unit("time", "unitTime")],
        "5": CHART.map((number) => account(seeding, number)),
        "6": [
            entry(seeding, "branch", branchName, {
                organization_unit_id: seeding.branchId,
                organization_unit_code: "CN01",
                organization_unit_name: branchName,
            }),
        ],
        "8": [
            bankAccount(seeding, { key: "bank-first", code: "0000000001", word: "bankFirst" }, branchName),
            bankAccount(seeding, { key: "bank-second", code: "0000000002", word: "bankSecond" }, branchName),
        ],
    }
}

const debt = (seeding: Seeding, key: string, side: 0 | 1, debtAmount: number): MisaStore["debts"][number] => ({
    accountObjectId: seeding.id(key),
    side,
    debtAmount,
    invoiceDebtAmount: 0,
    modifiedAt: seeding.at,
})

const held = (seeding: Seeding, key: string, quantity: number, price: number): MisaStore["stock"][number] => ({
    itemId: seeding.id(key),
    stockId: seeding.id("warehouse"),
    quantity,
    amount: quantity * price,
    modifiedAt: seeding.at,
})

/** The books of a shop somebody made by hand: the chart of accounts, the units and its own branch, nothing of the sample. */
const emptied = (books: MisaStore, seeding: Seeding, shopName: string): MisaStore => {
    const { "3": _warehouses, ...others } = catalogues(seeding, shopName)
    // the list of bank accounts stands empty, so a script reads it before and after it adds one
    return { ...books, objects: [], items: [], others: { ...others, "8": [] }, debts: [], stock: [] }
}

/**
 * The books of a shop: parties (two of them booking channels and one for guests without a name), items, a warehouse,
 * accounts, two bank accounts and what is owed; a shop made by hand starts with the chart of accounts alone. No app is
 * connected.
 */
export const misaSeed = (now: Date, { shop, place, content }: Opening): MisaStore => {
    const id = (key: string): string => misaGuid(shop.id, key)
    const seeding: Seeding = { id, at: new Date(now.getTime() - DAY_MS).toISOString(), branchId: id("branch") }
    const books: MisaStore = {
        companyName: place?.name ?? shop.name,
        companyCode: place?.fields.companyCode ?? "",
        connected: true,
        failNext: false,
        loseNext: false,
        branchId: seeding.branchId,
        objects: [
            party(seeding, { key: "company", code: "KH0001", word: "customerCompany" }, 0, false),
            party(seeding, { key: "person", code: "KH0002", word: "customerPerson" }, 1, false),
            party(seeding, { key: "supplier", code: "NCC0001", word: "supplier" }, 0, true),
            party(seeding, { key: "walk-in", code: "KL", word: "customerWalkIn" }, 1, false),
            party(seeding, { key: "channel-first", code: "KENH01", word: "channelFirst" }, 0, false),
            party(seeding, { key: "channel-second", code: "KENH02", word: "channelSecond" }, 0, false),
        ],
        items: [
            item(seeding, { key: "goods", code: "LY01", word: "goods" }, 150_000),
            item(seeding, { key: "second", code: "KT01", word: "goodsSecond" }, 320_000),
            item(seeding, { key: "service", code: "GQ01", word: "service" }, 30_000),
        ],
        others: catalogues(seeding, words("branch")),
        deleted: [],
        requests: [],
        debts: [debt(seeding, "company", 0, 495_000), debt(seeding, "supplier", 1, 1_200_000)],
        stock: [held(seeding, "goods", 40, 150_000), held(seeding, "second", 12, 320_000)],
        tokens: [],
        callbacks: [],
        lastCallbackError: null,
        recentCalls: {},
    }
    return content === "sample" ? books : emptied(books, seeding, shop.name)
}
