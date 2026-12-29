import { shopPictureUrl } from "@/modules/config"
import type {
    DeskData,
    DeskJob,
    DeskKind,
    DeskReader,
    DeskRow,
    DeskWords,
    KiotVietDocumentData,
    KiotVietStateData,
    KiotVietStore,
    KiotVietTag,
    KiotVietWords,
    SimulationActionBody,
} from "@/modules/types"
import { APP_WORDS } from "./kiotviet-words"
import { kiotvietStoreOf } from "@/modules/vendor-state"
import type { BadgeTone } from "@starci/grammar/common"

type Document = KiotVietStore["invoices"][number] | KiotVietStore["orders"][number]

const DONE: Readonly<Record<"invoice" | "order", number>> = { invoice: 1, order: 3 }
const CANCELLED: Readonly<Record<"invoice" | "order", number>> = { invoice: 2, order: 4 }
const ORDER_DELIVERING = 2
const TONES: Readonly<Record<KiotVietTag, BadgeTone>> = {
    done: "success",
    cancelled: "danger",
    draft: "warning",
    moving: "info",
}
const BAR_DAYS = 7
const DAY_MS = 86_400_000
/** The store is in Viet Nam, whatever the reader's machine says. */
const ZONE_MS = 25_200_000

const pad = (value: number): string => String(value).padStart(2, "0")

/** A sum with its thousands parted by commas, as the app writes it in every language. */
const money = (value: number): string => {
    const digits = String(value)
    return digits.length <= 3 ? digits : `${money(Number(digits.slice(0, -3)))},${digits.slice(-3)}`
}

const zoned = (instant: number): Date => new Date(instant + ZONE_MS)

const dateOf = (date: Date): string =>
    `${pad(date.getUTCDate())}/${pad(date.getUTCMonth() + 1)}/${date.getUTCFullYear()}`

const timeOf = (iso: string): string => {
    const date = zoned(Date.parse(iso))
    return `${dateOf(date)} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`
}

const totalOf = (document: Document): number =>
    document.lines.reduce((sum, line) => sum + line.quantity * (line.price - line.discount), 0) - document.discount

const tagOf = (document: Document, kind: "invoice" | "order"): KiotVietTag => {
    if (document.status === DONE[kind]) return "done"
    if (document.status === CANCELLED[kind]) return "cancelled"
    return document.status === ORDER_DELIVERING && kind === "order" ? "moving" : "draft"
}

const dayHead = (words: DeskWords, date: string, today: string): string =>
    date === today ? `${words("app.today").toLocaleUpperCase("vi")} ${date}` : date

const documentOf = (
    store: KiotVietStore,
    words: DeskWords,
    today: string,
    document: Document,
    kind: "invoice" | "order",
): KiotVietDocumentData => {
    const customer = store.customers.find((each) => each.id === document.customerId)
    const total = totalOf(document)
    const payments = "payments" in document ? document.payments : []
    const paid = "payments" in document ? payments.reduce((sum, each) => sum + each.amount, 0) : document.totalPayment
    const method = payments[0]?.method
    const time = timeOf(document.purchaseDate)
    return {
        id: document.id,
        code: document.code,
        customer: customer?.name ?? words("app.walkIn"),
        phone: customer?.contactNumber ?? "",
        time,
        day: dayHead(words, time.slice(0, 10), today),
        status: words(`${kind}Status.${document.status}`),
        tag: tagOf(document, kind),
        total,
        totalText: money(total),
        paidText: money(paid),
        method: method === undefined ? "" : words(`app.${method.toLowerCase()}`),
        note: document.description,
        branch: store.branches.find((each) => each.id === document.branchId)?.name ?? "",
        seller: store.users.find((each) => each.id === document.soldById)?.name ?? "",
        lines: document.lines.map((line) => {
            const product = store.products.find((each) => each.id === line.productId)
            return {
                name: product?.name ?? "",
                unit: product?.unit ?? "",
                barCode: product?.barCode ?? "",
                quantity: line.quantity,
                priceText: money(line.price),
                totalText: money(line.quantity * (line.price - line.discount)),
            }
        }),
    }
}

/** What the screens draw, from the store: newest documents first. */
const dataOf = (store: KiotVietStore, words: DeskWords, now: number): KiotVietStateData => {
    const today = dateOf(zoned(now))
    const invoices = store.invoices.toReversed().map((each) => documentOf(store, words, today, each, "invoice"))
    const standing = invoices.filter((each) => each.tag === "done")
    const todays = standing.filter((each) => each.time.startsWith(today))
    const bars = Array.from({ length: BAR_DAYS }, (_, index) => {
        const day = dateOf(zoned(now - (BAR_DAYS - 1 - index) * DAY_MS))
        return {
            day,
            total: standing.filter((each) => each.time.startsWith(day)).reduce((sum, each) => sum + each.total, 0),
        }
    })
    const branch = store.branches[0]
    return {
        store: store.front.name,
        code: store.front.retailer,
        logo: store.front.logo ? shopPictureUrl(store.front.logo) : "",
        branchId: branch?.id ?? "",
        branch: branch?.name ?? "",
        invoices,
        orders: store.orders.toReversed().map((each) => documentOf(store, words, today, each, "order")),
        customers: store.customers.toReversed().map((customer) => ({
            id: customer.id,
            code: customer.code,
            name: customer.name,
            phone: customer.contactNumber,
            address: customer.address,
            email: customer.email,
            note: customer.comments,
            groups: store.groups
                .filter((group) => customer.groupIds.includes(group.id))
                .map((group) => group.name)
                .join(", "),
            boughtText: money(
                store.invoices
                    .filter((each) => each.customerId === customer.id && each.status === DONE.invoice)
                    .reduce((sum, each) => sum + totalOf(each), 0),
            ),
        })),
        products: store.products.map((product) => ({
            id: product.id,
            code: product.code,
            barCode: product.barCode,
            name: product.name,
            unit: product.unit,
            category: store.categories.find((each) => each.id === product.categoryId)?.name ?? "",
            price: product.basePrice,
            priceText: money(product.basePrice),
            onHand: product.stock.reduce((sum, stock) => sum + stock.onHand, 0),
        })),
        overview: {
            today,
            count: todays.length,
            totalText: money(todays.reduce((sum, each) => sum + each.total, 0)),
            bars,
        },
    }
}

const runs = (id: string, label: string, action: string, body: SimulationActionBody): DeskJob => ({
    id,
    label,
    isDanger: false,
    run: { action, body },
    ask: null,
})

const gives = (job: DeskJob): DeskJob => ({ ...job, isDanger: true })

const asks = (id: string, label: string, action: string, values: Readonly<Record<string, string>>): DeskJob => ({
    id,
    label,
    isDanger: false,
    run: null,
    ask: { actionId: `kiotviet.${action}`, values },
})

const row = (id: string, title: string, status: string, tone: BadgeTone, jobs: ReadonlyArray<DeskJob>): DeskRow => ({
    id,
    title,
    detail: "",
    status,
    tone,
    facts: [],
    jobs,
    note: "",
})

const invoiceRow = (words: DeskWords, invoice: KiotVietDocumentData): DeskRow =>
    row(
        invoice.id,
        invoice.code,
        invoice.status,
        TONES[invoice.tag],
        invoice.tag === "done"
            ? [gives(runs("cancel", words("jobs.cancel"), "cancel-invoice", { invoiceId: invoice.id }))]
            : [],
    )

const orderRow = (words: DeskWords, order: KiotVietDocumentData): DeskRow =>
    row(
        order.id,
        order.code,
        order.status,
        TONES[order.tag],
        order.tag === "draft" || order.tag === "moving"
            ? [runs("complete", words("jobs.complete"), "complete-order", { orderId: order.id })]
            : [],
    )

const customerRows = (words: DeskWords, data: KiotVietStateData): ReadonlyArray<DeskRow> =>
    data.customers.map((customer) =>
        row(customer.id, customer.name, "", "muted", [
            asks("edit", words("jobs.edit"), "edit-customer", {
                customerId: customer.id,
                name: customer.name,
                contactNumber: customer.phone,
                address: customer.address,
                comments: customer.note,
            }),
            gives(runs("delete", words("jobs.delete"), "delete-customer", { customerId: customer.id })),
        ]),
    )

const productRows = (words: DeskWords, data: KiotVietStateData): ReadonlyArray<DeskRow> =>
    data.products.map((product) =>
        row(product.id, product.name, "", "muted", [
            asks("price", words("jobs.price"), "change-price", {
                productId: product.id,
                basePrice: String(product.price),
            }),
            asks("receive", words("jobs.receive"), "receive-stock", {
                branchId: data.branchId,
                productId: product.id,
                quantity: "10",
            }),
        ]),
    )

const kindOf = (id: string, words: DeskWords, rows: ReadonlyArray<DeskRow>): DeskKind => ({
    id,
    label: words(`kinds.${id}`),
    empty: words(`empty.${id}`),
    rows,
})

const appWords = (words: DeskWords): KiotVietWords =>
    Object.fromEntries(APP_WORDS.map((key): readonly [string, string] => [key, words(`app.${key}`)]))

/** The shop of KiotViet: invoices and orders newest first, then customers and goods. */
export const readKiotVietDesk: DeskReader = (state, words): DeskData => {
    const store = kiotvietStoreOf(state)
    const data = store === undefined ? null : dataOf(store, words, Date.now())
    return {
        state: data === null ? null : { vendor: "kiotviet", data, words: appWords(words) },
        title: words("title"),
        organization: data?.branch ?? "",
        address: "",
        kinds:
            data === null
                ? []
                : [
                      kindOf(
                          "invoices",
                          words,
                          data.invoices.map((each) => invoiceRow(words, each)),
                      ),
                      kindOf(
                          "orders",
                          words,
                          data.orders.map((each) => orderRow(words, each)),
                      ),
                      kindOf("customers", words, customerRows(words, data)),
                      kindOf("products", words, productRows(words, data)),
                  ],
    }
}
