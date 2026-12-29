import type { SepayTransaction } from "./sepay.contracts"
import { vietnamTime } from "./sepay-format.policy"
import { sepayV2Id } from "./sepay-v2-id.policy"
import type { SepayHeardState } from "./sepay-v2-webhook.policy"
import { sepayV2Fault, sepayV2Number, sepayV2Within } from "./sepay-v2-query.policy"

/** What a row needs beside the transaction. */
export interface SepayReadSource {
    /** The data of the shop, with what the app said to each webhook. */
    readonly state: SepayHeardState
    /** The shop, which keys the UUIDs. */
    readonly shopId: string
    /** Whether the app has set a webhook address. */
    readonly hasWebhook: boolean
}

const NUMBERS = ["amount_in_min", "amount_in_max", "amount_out_min", "amount_out_max"]
const SORTS = ["asc", "desc"]

/** What is wrong with the query of the transaction list; empty when nothing is. */
export const transactionFault = (query: URLSearchParams): string =>
    sepayV2Fault(query, NUMBERS, {
        transfer_type: ["in", "out"],
        webhook_success: ["0", "1"],
        transaction_date_sort: SORTS,
        amount_in_sort: SORTS,
        amount_out_sort: SORTS,
    })

// 1 once the app accepted it; a transfer whose webhook is on its way, failed or was never sent says 0
const webhookSuccess = ({ state, hasWebhook }: SepayReadSource, transaction: SepayTransaction): 0 | 1 | null => {
    if (state.webhookAccepted?.[String(transaction.id)]) return 1
    return hasWebhook ? 0 : null
}

/** `2026-03-18 09:00:00`, or ISO 8601 in Vietnam time when `timestamp_format=iso8601`. */
export const sepayV2Time = (iso: string, query: URLSearchParams): string => {
    const time = vietnamTime(iso)
    return query.get("timestamp_format") === "iso8601" ? `${time.replace(" ", "T")}+07:00` : time
}

/** Only the fields `fields` names, all of them without it. */
export const sepayV2Fields = (row: Readonly<Record<string, unknown>>, query: URLSearchParams): object => {
    const asked = query
        .get("fields")
        ?.split(",")
        .map((name) => name.trim())
    return asked ? Object.fromEntries(Object.entries(row).filter(([name]) => asked.includes(name))) : row
}

/** A transaction as API v2 shows it: ids are UUIDs and amounts whole numbers. */
export const sepayV2Transaction = (
    { state, shopId, hasWebhook }: SepayReadSource,
    transaction: SepayTransaction,
    query: URLSearchParams,
): Readonly<Record<string, unknown>> => {
    const account = state.accounts.find((candidate) => candidate.id === transaction.accountId)
    const subAccount = account?.subAccount ?? null
    return {
        id: sepayV2Id("transaction", shopId, transaction.id),
        transaction_date: sepayV2Time(transaction.at, query),
        account_number: account?.accountNumber ?? "",
        va: subAccount ?? "",
        transfer_type: transaction.amountIn > 0 ? "in" : "out",
        amount_in: transaction.amountIn,
        amount_out: transaction.amountOut,
        accumulated: transaction.accumulated,
        transaction_content: transaction.content,
        reference_number: transaction.reference,
        code: transaction.code,
        bank_brand_name: account?.bank ?? "",
        bank_account_id: sepayV2Id("account", shopId, transaction.accountId),
        va_id: subAccount === null ? null : sepayV2Id("va", shopId, subAccount),
        webhook_success: webhookSuccess({ state, shopId, hasWebhook }, transaction),
    }
}

const contains = (text: string, part: string): boolean => text.toLowerCase().includes(part.toLowerCase())

/** True when an amount lies in the range the query gives for it. */
const inRange = (amount: number, query: URLSearchParams, name: string): boolean => {
    const least = sepayV2Number(query, `${name}_min`)
    const most = sepayV2Number(query, `${name}_max`)
    return (least === null || amount >= least) && (most === null || amount <= most)
}

/** Whether a transaction passes every filter of the query. */
const passes = (source: SepayReadSource, transaction: SepayTransaction, query: URLSearchParams): boolean => {
    const row = sepayV2Transaction(source, transaction, new URLSearchParams())
    const same = (name: string, field: string = name): boolean => {
        const asked = query.get(name)
        return !asked || String(row[field]) === asked
    }
    const words = query.get("q")
    const content = query.get("transaction_content")
    return (
        (!words ||
            [transaction.reference, transaction.content, transaction.code ?? ""].some((each) =>
                contains(each, words),
            )) &&
        (!content || contains(transaction.content, content)) &&
        ["bank_account_id", "va_id", "bank_brand_name", "reference_number", "transfer_type", "webhook_success"].every(
            (name) => same(name),
        ) &&
        sepayV2Within(
            vietnamTime(transaction.at),
            query.get("transaction_date_from"),
            query.get("transaction_date_to"),
        ) &&
        inRange(transaction.amountIn, query, "amount_in") &&
        inRange(transaction.amountOut, query, "amount_out")
    )
}

/** The transactions recorded after `since_id`; an unknown id has none after it. */
const after = (source: SepayReadSource, since: string | null): ReadonlyArray<SepayTransaction> => {
    const all = source.state.transactions
    if (!since) return all
    const found = all.find((each) => sepayV2Id("transaction", source.shopId, each.id) === since)
    return found ? all.filter((each) => each.id > found.id) : []
}

const ORDERS: ReadonlyArray<readonly [string, (transaction: SepayTransaction) => number]> = [
    ["amount_in_sort", (transaction) => transaction.amountIn],
    ["amount_out_sort", (transaction) => transaction.amountOut],
    ["transaction_date_sort", (transaction) => transaction.id],
]

/** The filtered transactions in the asked order, the newest first when none is asked. */
export const sepayV2Transactions = (
    source: SepayReadSource,
    query: URLSearchParams,
): ReadonlyArray<SepayTransaction> => {
    const rows = after(source, query.get("since_id")).filter((each) => passes(source, each, query))
    const order = ORDERS.find(([name]) => query.has(name))
    if (!order) return rows
    const [name, valueOf] = order
    const sign = query.get(name) === "asc" ? 1 : -1
    return rows.toSorted((left, right) => sign * (valueOf(left) - valueOf(right)))
}
