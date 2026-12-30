import { matches, productsFound } from "@/components/leaves/KiotVietGlyph"
import type { KiotVietStateData } from "@/modules/types"

/** The lists that can be searched and sorted, and the orders each offers; the first is how the rows come. */
export const SORTS = {
    invoices: ["newest", "oldest", "highest"],
    customers: ["newest", "name", "bought"],
    products: ["newest", "name", "priceUp", "priceDown", "stockMost", "stockLeast"],
} as const

/** A list that can be searched and sorted. */
export type KiotVietFound = keyof typeof SORTS

/** Whether the list of a kind is one of them. */
export const isFindable = (id: string): id is KiotVietFound => id in SORTS

const figureOf = (text: string): number => Number(text.replaceAll(",", ""))

type Order<Row> = Readonly<Record<string, (left: Row, right: Row) => number>>

const arranged = <Row>(rows: ReadonlyArray<Row>, orders: Order<Row>, sort: string): ReadonlyArray<Row> => {
    const order = orders[sort]
    return order === undefined ? rows : rows.toSorted(order)
}

/** The store with the rows of one list narrowed to the query and put in the chosen order. */
export const foundIn = (
    data: KiotVietStateData,
    kind: KiotVietFound,
    query: string,
    sort: string,
): KiotVietStateData => {
    if (kind === "invoices") {
        const rows = data.invoices.filter((each) => matches(query, [each.code, each.customer, each.phone]))
        const orders = {
            oldest: () => 0,
            highest: (left: (typeof rows)[number], right: (typeof rows)[number]) => right.total - left.total,
        }
        return { ...data, invoices: sort === "oldest" ? rows.toReversed() : arranged(rows, orders, sort) }
    }
    if (kind === "customers") {
        const rows = data.customers.filter((each) => matches(query, [each.name, each.phone, each.code]))
        const orders: Order<(typeof rows)[number]> = {
            name: (left, right) => left.name.localeCompare(right.name, "vi"),
            bought: (left, right) => figureOf(right.boughtText) - figureOf(left.boughtText),
        }
        return { ...data, customers: arranged(rows, orders, sort) }
    }
    const rows = productsFound(data.products, query)
    const orders: Order<(typeof rows)[number]> = {
        name: (left, right) => left.name.localeCompare(right.name, "vi"),
        priceUp: (left, right) => left.price - right.price,
        priceDown: (left, right) => right.price - left.price,
        stockMost: (left, right) => right.onHand - left.onHand,
        stockLeast: (left, right) => left.onHand - right.onHand,
    }
    return { ...data, products: arranged(rows, orders, sort) }
}
