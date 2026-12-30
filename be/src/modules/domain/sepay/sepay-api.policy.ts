import { timingSafeEqual } from "node:crypto"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { SepayState } from "./sepay.contracts"
import { sepayData, sepayNotFound, sepayTooManyRequests, sepayUnauthorized } from "./sepay-answer.policy"
import {
    accountRow,
    countedAccounts,
    countedTransactions,
    listedAccounts,
    listedTransactions,
    transactionRow,
} from "./sepay-filter.policy"

const CALLS_A_SECOND = 2
const SECOND_MS = 1000

type Read = (request: SimulationRequest, context: SimulationContext<SepayState>) => SimulationResponse

/** Counts the call against the limit; true when two calls were already served within the last second. */
const overLimit = (context: SimulationContext<SepayState>): boolean => {
    // the simulated clock runs at the speed of the real one, so a span on it is a real span
    const now = context.now().getTime()
    const recent = context.state.recentCalls.filter((at) => at <= now && now - at < SECOND_MS)
    const over = recent.length >= CALLS_A_SECOND
    context.state.recentCalls = over ? recent : [...recent, now]
    return over
}

/** Equality of two secrets in a time that does not depend on where they differ. */
const sameText = (given: string, expected: string): boolean => {
    const one = Buffer.from(given)
    const two = Buffer.from(expected)
    return one.length === two.length && timingSafeEqual(one, two)
}

/** Whether the call carries this API token; an empty one never matches. */
export const carriesToken = (request: SimulationRequest, token: string): boolean =>
    token !== "" && sameText(request.headers.authorization ?? "", `Bearer ${token}`)

const get = (pattern: string, read: Read): SimulationRoute<SepayState> => ({
    method: "GET",
    pattern,
    access: "token",
    handle: (request, context) => {
        if (overLimit(context)) return sepayTooManyRequests()
        if (!carriesToken(request, context.settings.values.apiToken ?? "")) return sepayUnauthorized()
        return read(request, context)
    },
})

/** The user API of `my.sepay.vn`, read only. */
export const SEPAY_ROUTES: ReadonlyArray<SimulationRoute<SepayState>> = [
    get("/userapi/transactions/list", ({ query }, { state }) =>
        sepayData({ transactions: listedTransactions(state, query).map((row) => transactionRow(state, row)) }),
    ),
    get("/userapi/transactions/count", ({ query }, { state }) =>
        sepayData({ count_transactions: countedTransactions(state, query).length }),
    ),
    get("/userapi/transactions/details/:id", ({ params }, { state }) => {
        const found = state.transactions.find((transaction) => String(transaction.id) === params.id)
        return found ? sepayData({ transaction: transactionRow(state, found) }) : sepayNotFound()
    }),
    get("/userapi/bankaccounts/list", ({ query }, { state }) =>
        sepayData({ bankaccounts: listedAccounts(state, query).map((row) => accountRow(state, row)) }),
    ),
    get("/userapi/bankaccounts/count", ({ query }, { state }) =>
        sepayData({ count_bankaccounts: countedAccounts(state, query).length }),
    ),
    get("/userapi/bankaccounts/details/:id", ({ params }, { state }) => {
        const found = state.accounts.find((account) => account.id === params.id)
        return found ? sepayData({ bankaccount: accountRow(state, found) }) : sepayNotFound()
    }),
]
