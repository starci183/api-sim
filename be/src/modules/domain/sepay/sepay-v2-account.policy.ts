import type { SepayAccount } from "./sepay.contracts"
import { sepayV2Id } from "./sepay-v2-id.policy"
import { sepayV2Fault, sepayV2Number, sepayV2Within } from "./sepay-v2-query.policy"
import { sepayV2Time, type SepayReadSource } from "./sepay-v2-transaction.policy"
import { vietnamTime } from "./sepay-format.policy"
import { SEPAY_ACCOUNT_CREATED_AT, SEPAY_BANKS } from "./sepay.templates"

const SORTS = ["asc", "desc"]

/** What is wrong with the query of the account list; empty when nothing is. */
export const accountFault = (query: URLSearchParams): string =>
    sepayV2Fault(query, ["accumulated_min", "accumulated_max"], {
        active: ["0", "1"],
        created_at_sort: SORTS,
        last_transaction_sort: SORTS,
        accumulated_sort: SORTS,
    })

const lastTransferAt = ({ state }: SepayReadSource, accountId: string): string | null =>
    state.transactions.find((transaction) => transaction.accountId === accountId)?.at ?? null

/** A bank account as API v2 shows it. */
export const sepayV2Account = (
    source: SepayReadSource,
    account: SepayAccount,
    label: string,
    query: URLSearchParams,
): Readonly<Record<string, unknown>> => {
    const bank = SEPAY_BANKS[account.bank]
    const last = lastTransferAt(source, account.id)
    return {
        id: sepayV2Id("account", source.shopId, account.id),
        account_holder_name: account.holder,
        account_number: account.accountNumber,
        accumulated: account.balance,
        last_transaction: last === null ? "" : sepayV2Time(last, query),
        label,
        // guess: the simulator's accounts are personal accounts connected by API, without official virtual accounts
        account_type: "personal",
        active: 1,
        created_at: SEPAY_ACCOUNT_CREATED_AT,
        bank_short_name: account.bank,
        bank_full_name: bank?.fullName ?? account.bank,
        bank_bin: bank?.bin ?? "",
        bank_code: bank?.code ?? "",
        connection_type: "api",
        official_va_supported: false,
        va_only: false,
    }
}

/** The filtered accounts, in the asked order. Every account of the simulator is active. */
export const sepayV2Accounts = (source: SepayReadSource, query: URLSearchParams): ReadonlyArray<SepayAccount> => {
    const shortName = query.get("bank_short_name")?.toLowerCase()
    const words = query.get("q")?.toLowerCase()
    const least = sepayV2Number(query, "accumulated_min")
    const most = sepayV2Number(query, "accumulated_max")
    const lastOf = (account: SepayAccount): string => {
        const last = lastTransferAt(source, account.id)
        return last === null ? "" : vietnamTime(last)
    }
    const rows = source.state.accounts.filter(
        (account) =>
            query.get("active") !== "0" &&
            (!shortName || account.bank.toLowerCase() === shortName) &&
            (!words || `${account.holder} ${account.accountNumber}`.toLowerCase().includes(words)) &&
            (least === null || account.balance >= least) &&
            (most === null || account.balance <= most) &&
            sepayV2Within(lastOf(account), query.get("last_transaction_from"), query.get("last_transaction_to")),
    )
    const orders: ReadonlyArray<readonly [string, (account: SepayAccount) => string | number]> = [
        ["accumulated_sort", (account) => account.balance],
        ["last_transaction_sort", lastOf],
    ]
    const order = orders.find(([name]) => query.has(name))
    if (!order) return rows
    const [name, valueOf] = order
    const sign = query.get(name) === "asc" ? 1 : -1
    return rows.toSorted((left, right) => sign * (valueOf(left) < valueOf(right) ? -1 : 1))
}
