import { matches, productsFound } from "./kiotviet-text"

/** What an invoice is found and ordered by. */
interface InvoiceRow {
    readonly code: string
    readonly customer: string
    readonly phone: string
    readonly total: number
}

/** What a customer is found and ordered by. */
interface CustomerRow {
    readonly name: string
    readonly phone: string
    readonly code: string
    readonly boughtText: string
}

/** What a product is found and ordered by. */
interface ProductRow {
    readonly name: string
    readonly code: string
    readonly barCode: string
    readonly price: number
    readonly onHand: number
}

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

/** The invoices a typed code, name or phone finds, in the chosen order. */
export const foundInvoices = <Row extends InvoiceRow>(
    all: ReadonlyArray<Row>,
    query: string,
    sort: string,
): ReadonlyArray<Row> => {
    const rows = all.filter((each) => matches(query, [each.code, each.customer, each.phone]))
    if (sort === "oldest") return rows.toReversed()
    return arranged(rows, { highest: (left, right) => right.total - left.total }, sort)
}

/** The customers a typed name, phone or code finds, in the chosen order. */
export const foundCustomers = <Row extends CustomerRow>(
    all: ReadonlyArray<Row>,
    query: string,
    sort: string,
): ReadonlyArray<Row> => {
    const rows = all.filter((each) => matches(query, [each.name, each.phone, each.code]))
    const orders: Order<Row> = {
        name: (left, right) => left.name.localeCompare(right.name, "vi"),
        bought: (left, right) => figureOf(right.boughtText) - figureOf(left.boughtText),
    }
    return arranged(rows, orders, sort)
}

/** The goods a typed name, code or bar code finds, in the chosen order. */
export const foundProducts = <Row extends ProductRow>(
    all: ReadonlyArray<Row>,
    query: string,
    sort: string,
): ReadonlyArray<Row> => {
    const orders: Order<Row> = {
        name: (left, right) => left.name.localeCompare(right.name, "vi"),
        priceUp: (left, right) => left.price - right.price,
        priceDown: (left, right) => right.price - left.price,
        stockMost: (left, right) => right.onHand - left.onHand,
        stockLeast: (left, right) => left.onHand - right.onHand,
    }
    return arranged(productsFound(all, query), orders, sort)
}
