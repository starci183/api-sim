import type { SepayAccount, SepayState, SepayTransaction } from "./sepay.contracts"
import { apiAmount, vietnamTime } from "./sepay-format.policy"
import { SEPAY_ACCOUNT_CREATED_AT, SEPAY_BANKS, SEPAY_SHOP } from "./sepay.templates"

const TRANSACTION_LIMIT = 5000
const ACCOUNT_LIMIT = 100

/** The number a query parameter holds, or null when it is absent or no number. */
const numberOf = (query: URLSearchParams, name: string): number | null => {
    const text = query.get(name)?.trim()
    if (!text) return null
    const value = Number(text)
    return Number.isFinite(value) ? value : null
}

// guess: a date without a time covers the whole day, at both ends
const within = (time: string, min: string | null, max: string | null): boolean =>
    (!min || time >= min) && (!max || time.slice(0, max.length) <= max)

/** The `limit` of a list: the given whole number, never above `most`; the default when absent or unusable. */
const limited = <T>(rows: ReadonlyArray<T>, query: URLSearchParams, fallback: number): ReadonlyArray<T> => {
    const asked = numberOf(query, "limit")
    const limit = asked !== null && asked >= 1 ? Math.min(Math.floor(asked), TRANSACTION_LIMIT) : fallback
    return rows.slice(0, limit)
}

/** The filters `count` and `list` share: account, dates and `since_id`, which is inclusive. */
export const countedTransactions = (state: SepayState, query: URLSearchParams): ReadonlyArray<SepayTransaction> => {
    const accountNumber = query.get("account_number")
    const min = query.get("transaction_date_min")
    const max = query.get("transaction_date_max")
    const sinceId = numberOf(query, "since_id")
    return state.transactions.filter(
        (transaction) =>
            (!accountNumber ||
                state.accounts.some((a) => a.id === transaction.accountId && a.accountNumber === accountNumber)) &&
            within(vietnamTime(transaction.at), min, max) &&
            (sinceId === null || transaction.id >= sinceId),
    )
}

/** The rows of `transactions/list`, the newest first. */
export const listedTransactions = (state: SepayState, query: URLSearchParams): ReadonlyArray<SepayTransaction> => {
    const reference = query.get("reference_number")
    const amountIn = numberOf(query, "amount_in")
    const amountOut = numberOf(query, "amount_out")
    const rows = countedTransactions(state, query).filter(
        (transaction) =>
            (!reference || transaction.reference === reference) &&
            (amountIn === null || transaction.amountIn === amountIn) &&
            (amountOut === null || transaction.amountOut === amountOut),
    )
    return limited(rows, query, TRANSACTION_LIMIT)
}

/** A transaction as the API shows it: ids and amounts are texts. */
export const transactionRow = (state: SepayState, transaction: SepayTransaction): object => {
    const account = state.accounts.find((candidate) => candidate.id === transaction.accountId)
    return {
        id: String(transaction.id),
        bank_brand_name: account?.bank ?? "",
        account_number: account?.accountNumber ?? "",
        transaction_date: vietnamTime(transaction.at),
        amount_out: apiAmount(transaction.amountOut),
        amount_in: apiAmount(transaction.amountIn),
        accumulated: apiAmount(transaction.accumulated),
        transaction_content: transaction.content,
        reference_number: transaction.reference,
        code: transaction.code,
        sub_account: account?.subAccount ?? null,
        bank_account_id: transaction.accountId,
    }
}

const lastTransferAt = (state: SepayState, accountId: string): string => {
    const latest = state.transactions.find((transaction) => transaction.accountId === accountId)
    return latest ? vietnamTime(latest.at) : ""
}

/** The accounts `bankaccounts/count` counts: every filter but `limit`. */
export const countedAccounts = (state: SepayState, query: URLSearchParams): ReadonlyArray<SepayAccount> => {
    const shortName = query.get("short_name")?.toLowerCase()
    const sinceId = numberOf(query, "since_id")
    const least = numberOf(query, "accumulated_min")
    const most = numberOf(query, "accumulated_max")
    const min = query.get("last_transaction_date_min")
    const max = query.get("last_transaction_date_max")
    return state.accounts.filter(
        (account) =>
            (!shortName || account.bank.toLowerCase() === shortName) &&
            (sinceId === null || Number(account.id) >= sinceId) &&
            (least === null || account.balance >= least) &&
            (most === null || account.balance <= most) &&
            within(lastTransferAt(state, account.id), min, max),
    )
}

/** The rows of `bankaccounts/list`. */
export const listedAccounts = (state: SepayState, query: URLSearchParams): ReadonlyArray<SepayAccount> =>
    limited(countedAccounts(state, query), query, ACCOUNT_LIMIT)

/** A bank account as the API shows it: every value is a text. */
export const accountRow = (state: SepayState, account: SepayAccount): object => {
    const bank = SEPAY_BANKS[account.bank]
    return {
        id: account.id,
        account_holder_name: account.holder,
        account_number: account.accountNumber,
        accumulated: apiAmount(account.balance),
        last_transaction: lastTransferAt(state, account.id),
        label: SEPAY_SHOP,
        active: "1",
        created_at: SEPAY_ACCOUNT_CREATED_AT,
        bank_short_name: account.bank,
        bank_full_name: bank?.fullName ?? account.bank,
        bank_bin: bank?.bin ?? "",
        bank_code: bank?.code ?? "",
    }
}
