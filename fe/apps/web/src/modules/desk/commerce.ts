import { amountDigits } from "@/modules/config"
import type { DeskData, DeskJob, DeskKind, DeskRow, DeskWords, SimulationActionBody } from "@/modules/types"
import type { BadgeTone } from "@starci/grammar/common"

const joined = (...parts: ReadonlyArray<string>): string => parts.filter((part) => part !== "").join(" · ")

const fact = (id: string, words: DeskWords, value: string) =>
    value === "" ? [] : [{ id, term: words(`fields.${id}`), description: value }]

const runs = (id: string, words: DeskWords, action: string, body: SimulationActionBody): DeskJob => ({
    id,
    label: words(`jobs.${id}`),
    isDanger: id === "cancel" || id === "refund",
    run: { action, body },
    ask: null,
})
const money = (words: DeskWords, value: number): string => words("money", { sum: amountDigits(value) })

/** What a vendor's records have in common once its own names are read. */
export interface CommerceOrder {
    readonly id: number
    readonly name: string
    readonly isCancelled: boolean
    readonly isApproved: boolean
    readonly isSent: boolean
    readonly financialStatus: string
    readonly sourceName: string
    readonly total: number
    readonly note: string | null
    readonly customer: CommercePerson | null
    readonly lines: ReadonlyArray<CommerceLine>
}

/** A name as the two words the vendor keeps it in. */
export interface CommercePerson {
    readonly first_name: string
    readonly last_name: string
}

/** One line of goods. */
export interface CommerceLine {
    readonly title: string
    readonly quantity: number
}

/** A customer with what the shop counted. */
export interface CommerceCustomer extends CommercePerson {
    readonly id: number
    readonly phone: string
    readonly email: string
    readonly note: string | null
    readonly orders: number
    readonly spent: number
}

/** One form of a product that can be bought, with the name of its product. */
export interface CommerceVariant {
    readonly id: number
    readonly product: string
    readonly title: string
    readonly sku: string
    readonly price: number
    readonly stock: number
}

/** How one vendor's orders move: what its approval is called and whether goods leave before it. */
export interface CommerceRules {
    readonly vendor: "haravan" | "sapo"
    readonly approval: "confirm" | "approve"
    readonly shipsUnapproved: boolean
}

/** The records of one shop in the common words, oldest first. */
export interface CommerceShop {
    readonly orders: ReadonlyArray<CommerceOrder>
    readonly customers: ReadonlyArray<CommerceCustomer>
    readonly variants: ReadonlyArray<CommerceVariant>
}

const nameOf = (person: CommercePerson): string => `${person.last_name} ${person.first_name}`.trim()

/** Where an order stands: the badge of its row. */
const stageOf = (order: CommerceOrder): readonly [string, BadgeTone] => {
    if (order.isCancelled) return ["cancelled", "danger"]
    if (order.financialStatus === "refunded") return ["refunded", "muted"]
    if (order.isSent) return ["sent", order.financialStatus === "paid" ? "success" : "info"]
    if (order.isApproved) return ["approved", "info"]
    return ["new", "warning"]
}

/** Only what the order allows now. */
const jobsOf = (words: DeskWords, order: CommerceOrder, rules: CommerceRules): ReadonlyArray<DeskJob> => {
    const body = { orderId: order.id }
    const isPaid = order.financialStatus === "paid"
    const refund = isPaid ? [runs("refund", words, "refund", body)] : []
    if (order.isCancelled) return refund
    const { isApproved, isSent } = order
    return [
        ...(isApproved ? [] : [runs(rules.approval, words, rules.approval, body)]),
        ...(order.financialStatus === "pending" ? [runs("payment", words, "payment", body)] : []),
        ...(!isSent && (isApproved || rules.shipsUnapproved) ? [runs("ship", words, "ship", body)] : []),
        ...refund,
        ...(isSent ? [] : [runs("cancel", words, "cancel", body)]),
    ]
}

const orderRow = (words: DeskWords, order: CommerceOrder, rules: CommerceRules): DeskRow => {
    const [stage, tone] = stageOf(order)
    const jobs = jobsOf(words, order, rules)
    return {
        id: String(order.id),
        title: order.customer ? nameOf(order.customer) : words("walkIn"),
        detail: joined(order.name, money(words, order.total)),
        status: words(`stages.${stage}`),
        tone,
        facts: [
            ...fact("goods", words, order.lines.map((line) => `${line.title} x${line.quantity}`).join(", ")),
            ...fact("total", words, money(words, order.total)),
            ...fact("payment", words, words(`payments.${order.financialStatus}`)),
            ...fact("channel", words, words(`channels.${order.sourceName}`)),
            ...fact("note", words, order.note ?? ""),
        ],
        jobs,
        note: jobs.length > 0 ? "" : words("closed"),
    }
}

const customerRow = (words: DeskWords, customer: CommerceCustomer): DeskRow => ({
    id: String(customer.id),
    title: nameOf(customer),
    detail: joined(customer.phone, money(words, customer.spent)),
    status: words("orderCount", { count: customer.orders }),
    tone: "muted",
    facts: [
        ...fact("phone", words, customer.phone),
        ...fact("email", words, customer.email),
        ...fact("note", words, customer.note ?? ""),
    ],
    jobs: [],
    note: "",
})

const variantRow = (words: DeskWords, variant: CommerceVariant, rules: CommerceRules): DeskRow => ({
    id: String(variant.id),
    title: `${variant.product} - ${variant.title}`,
    detail: joined(variant.sku, money(words, variant.price)),
    status: words("onHand", { count: variant.stock }),
    tone: variant.stock > 0 ? "success" : "danger",
    facts: fact("price", words, money(words, variant.price)),
    jobs: [
        {
            id: "price",
            label: words("jobs.price"),
            isDanger: false,
            run: null,
            ask: {
                actionId: `${rules.vendor}.product`,
                values: { variantId: String(variant.id), price: String(variant.price) },
            },
        },
    ],
    note: "",
})

const kindOf = (id: string, words: DeskWords, rows: ReadonlyArray<DeskRow>): DeskKind => ({
    id,
    label: words(`kinds.${id}`),
    empty: words(`empty.${id}`),
    rows,
})

/** The kinds of a shop's desk: orders newest first, then customers and goods. */
const commerceKinds = (shop: CommerceShop, rules: CommerceRules, words: DeskWords): ReadonlyArray<DeskKind> => [
    kindOf(
        "orders",
        words,
        shop.orders.toReversed().map((order) => orderRow(words, order, rules)),
    ),
    kindOf(
        "customers",
        words,
        shop.customers.toReversed().map((each) => customerRow(words, each)),
    ),
    kindOf(
        "products",
        words,
        shop.variants.map((variant) => variantRow(words, variant, rules)),
    ),
]

/** What a vendor's reader has made of its own records. */
export interface CommerceDesk {
    readonly state: DeskData["state"]
    readonly organization: string
    readonly address: string
    readonly shop: CommerceShop
}

/** The desk of one shop; without records it keeps its title and nothing else. */
export const commerceDesk = (desk: CommerceDesk | null, rules: CommerceRules, words: DeskWords): DeskData => ({
    state: desk?.state ?? null,
    title: words("title"),
    organization: desk?.organization ?? "",
    address: desk?.address ?? "",
    kinds: desk === null ? [] : commerceKinds(desk.shop, rules, words),
})
