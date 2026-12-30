/** `/invoices` and `/payments`. */
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { KiotVietInvoice, KiotVietStore } from "./kiotviet.contracts"
import { kiotvietError, kiotvietMissing, kiotvietOk } from "./kiotviet-answer.policy"
import { invoiceEvent } from "./kiotviet-event.policy"
import { kiotvietChange, kiotvietWrite } from "./kiotviet-input.policy"
import { listOf, pageOf, type KiotVietRow } from "./kiotviet-page.policy"
import { kiotvietRoute, kiotvietLookups } from "./kiotviet-route.policy"
import { cancelInvoice, linesOf, receiptOf, sell } from "./kiotviet-sale.policy"
import { invoiceCancelSchema, invoiceChangeSchema, invoiceCreateSchema, paymentSchema } from "./kiotviet.schema"
import { invoiceView } from "./kiotviet-view.mapper"

type Context = SimulationContext<KiotVietStore>

const CANCELLED = 2

/** The rows of a list of documents, by the filters invoices and orders share. */
export const documentRows = (rows: ReadonlyArray<KiotVietRow>, query: URLSearchParams): ReadonlyArray<KiotVietRow> => {
    const wanted = (name: string, key: string): ((row: KiotVietRow) => boolean) => {
        const values = listOf(query, name)
        return (row) => values.length === 0 || values.includes(String(row[key]))
    }
    const code = query.get("customerCode")
    return rows
        .filter(wanted("branchIds", "branchId"))
        .filter(wanted("customerIds", "customerId"))
        .filter(wanted("status", "status"))
        .filter((row) => !code || row.customerCode === code)
}

const withPayment = (query: URLSearchParams): boolean => query.get("includePayment")?.toLowerCase() === "true"

const list = ({ query }: SimulationRequest, { state }: Context): SimulationResponse => {
    const order = query.get("orderId")
    const rows = state.invoices
        .filter((each) => !order || each.orderId === order)
        .map((each) => invoiceView(state, each, withPayment(query)))
    return kiotvietOk(pageOf(documentRows(rows, query), query))
}

const one = ({ state }: Context, invoice: KiotVietInvoice | undefined): SimulationResponse => {
    if (!invoice) return kiotvietMissing("The invoice")
    const order = state.orders.find((each) => each.id === invoice.orderId)
    return kiotvietOk({ ...invoiceView(state, invoice, true), orderCode: order?.code ?? null })
}

const byId = ({ state }: Context, id: string | undefined): KiotVietInvoice | undefined =>
    state.invoices.find((each) => each.id === id)

const create = (request: SimulationRequest, context: Context): SimulationResponse =>
    kiotvietWrite(request, invoiceCreateSchema, (body) => {
        const { state } = context
        if (!state.branches.some((each) => each.id === body.branchId)) return kiotvietError(400, "Unknown branchId")
        if (body.customerId && !state.customers.some((each) => each.id === body.customerId))
            return kiotvietError(400, "Unknown customerId")
        const lines = linesOf(state, body.invoiceDetails)
        if (!lines) return kiotvietError(400, "Unknown product in invoiceDetails")
        const order = state.orders.find((each) => each.id === body.orderId)
        const { document } = sell(
            context,
            {
                branchId: body.branchId,
                customerId: body.customerId ?? null,
                soldById: body.soldById ?? state.users[0]?.id ?? "",
                lines,
                discount: body.discount ?? 0,
                description: "",
                purchaseDate: body.purchaseDate,
            },
            { amount: body.totalPayment ?? 0, method: body.method ?? "Cash", accountId: body.accountId ?? null },
            order?.id ?? null,
        )
        return kiotvietOk(invoiceView(state, document, true))
    })

const change = (request: SimulationRequest, context: Context): SimulationResponse =>
    kiotvietChange(
        request,
        { thing: byId(context, request.params.id), what: "The invoice", schema: invoiceChangeSchema },
        (invoice, body) => {
            if (invoice.status === CANCELLED) return kiotvietError(400, "The invoice is cancelled")
            const { status, soldById, description } = body
            if (soldById) invoice.soldById = soldById
            if (description !== undefined && description !== null) invoice.description = description
            if (status === CANCELLED) cancelInvoice(context, invoice)
            else {
                if (status) invoice.status = status
                invoice.modifiedDate = context.now().toISOString()
                invoiceEvent(context, invoice)
            }
            return kiotvietOk(invoiceView(context.state, invoice, true))
        },
    )

const cancel = (request: SimulationRequest, context: Context): SimulationResponse =>
    kiotvietWrite(request, invoiceCancelSchema, (body) => {
        const invoice = byId(context, body.id)
        if (!invoice) return kiotvietMissing("The invoice")
        cancelInvoice(context, invoice, body.isVoidPayment ?? false)
        return kiotvietOk(invoiceView(context.state, invoice, true))
    })

const pay = (request: SimulationRequest, context: Context): SimulationResponse =>
    kiotvietWrite(request, paymentSchema, ({ amount, method, accountId = null, invoiceId }) => {
        const invoice = byId(context, invoiceId)
        if (!invoice) return kiotvietMissing("The invoice")
        if (invoice.status === CANCELLED) return kiotvietError(400, "The invoice is cancelled")
        const taken = { amount, method, accountId }
        const receipt = receiptOf(context, taken, `${invoice.code}-${invoice.payments.length + 1}`)
        invoice.payments.push(receipt)
        invoice.modifiedDate = context.now().toISOString()
        invoiceEvent(context, invoice)
        return kiotvietOk({
            paymentId: Number(receipt.id),
            paymentCode: receipt.code,
            amount,
            method,
            accountId: accountId === null ? null : Number(accountId),
            invoiceId: Number(invoice.id),
            // the page writes this one key with a capital
            DocumentCode: invoice.code,
        })
    })

/** The routes of the invoices. */
export const KIOTVIET_INVOICE_ROUTES: ReadonlyArray<SimulationRoute<KiotVietStore>> = [
    kiotvietRoute("GET", "/invoices", list),
    ...kiotvietLookups({ path: "/invoices", records: ({ state }) => state.invoices, one }),
    kiotvietRoute("POST", "/invoices", create),
    kiotvietRoute("PUT", "/invoices/:id", change),
    // the id travels in the body, not in the path
    kiotvietRoute("DELETE", "/invoices", cancel),
    kiotvietRoute("POST", "/payments", pay),
]
