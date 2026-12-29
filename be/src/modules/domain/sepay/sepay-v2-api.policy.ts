import { timingSafeEqual } from "node:crypto"
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation"
import type { SepayState } from "./sepay.contracts"
import { accountFault, sepayV2Account, sepayV2Accounts } from "./sepay-v2-account.policy"
import {
    sepayV2Data,
    sepayV2Invalid,
    sepayV2NotFound,
    sepayV2TooManyRequests,
    sepayV2Unauthorized,
} from "./sepay-v2-answer.policy"
import { sepayV2Id } from "./sepay-v2-id.policy"
import { sepayV2Paged } from "./sepay-v2-query.policy"
import {
    sepayV2Fields,
    sepayV2Transaction,
    sepayV2Transactions,
    transactionFault,
    type SepayReadSource,
} from "./sepay-v2-transaction.policy"

const CALLS_A_SECOND = 3
const SECOND_MS = 1000

/** The state with the times of the latest v2 calls, which have a limit of their own. */
type Limited = SepayState & { recentV2Calls?: Array<number> }

type Read = (
    request: SimulationRequest,
    context: SimulationContext<SepayState>,
    source: SepayReadSource,
) => SimulationResponse

/** Counts the call; true when three were already served within the last second. SePay checks this before the token. */
const overLimit = (context: SimulationContext<SepayState>): boolean => {
    const state: Limited = context.state
    const now = context.now().getTime()
    const recent = (state.recentV2Calls ?? []).filter((at) => at <= now && now - at < SECOND_MS)
    const over = recent.length >= CALLS_A_SECOND
    state.recentV2Calls = over ? recent : [...recent, now]
    return over
}

const carries = (request: SimulationRequest, token: string): boolean => {
    const given = Buffer.from(request.headers.authorization ?? "")
    const expected = Buffer.from(`Bearer ${token}`)
    return token !== "" && given.length === expected.length && timingSafeEqual(given, expected)
}

const get = (pattern: string, read: Read): SimulationRoute<SepayState> => ({
    method: "GET",
    pattern,
    access: "token",
    handle: (request, context) => {
        if (overLimit(context)) return sepayV2TooManyRequests()
        if (request.headers.authorization === undefined) return sepayV2Unauthorized("Missing Authorization header")
        if (!carries(request, context.settings.values.apiToken ?? "")) return sepayV2Unauthorized()
        const source = {
            state: context.state,
            shopId: context.shop.id,
            hasWebhook: context.settings.webhookUrl !== "",
        }
        return read(request, context, source)
    },
})

/** The read calls of API v2 at `userapi.sepay.vn/v2`: transactions and bank accounts. */
export const SEPAY_V2_ROUTES: ReadonlyArray<SimulationRoute<SepayState>> = [
    get("/v2/transactions", ({ query }, _context, source) => {
        const fault = transactionFault(query)
        if (fault !== "") return sepayV2Invalid(fault)
        const { rows, meta } = sepayV2Paged(sepayV2Transactions(source, query), query)
        return sepayV2Data(
            rows.map((row) => sepayV2Fields(sepayV2Transaction(source, row, query), query)),
            meta,
        )
    }),
    get("/v2/transactions/:id", ({ params, query }, { state }, source) => {
        const found = state.transactions.find((each) => sepayV2Id("transaction", source.shopId, each.id) === params.id)
        return found ? sepayV2Data(sepayV2Transaction(source, found, query)) : sepayV2NotFound()
    }),
    get("/v2/bank-accounts", ({ query }, { shop }, source) => {
        const fault = accountFault(query)
        if (fault !== "") return sepayV2Invalid(fault)
        const { rows, meta } = sepayV2Paged(sepayV2Accounts(source, query), query)
        return sepayV2Data(
            rows.map((row) => sepayV2Account(source, row, shop.name, query)),
            meta,
        )
    }),
    get("/v2/bank-accounts/:id", ({ params, query }, { state, shop }, source) => {
        const found = state.accounts.find((each) => sepayV2Id("account", source.shopId, each.id) === params.id)
        return found ? sepayV2Data(sepayV2Account(source, found, shop.name, query)) : sepayV2NotFound()
    }),
    get("/v2/*path", () => sepayV2NotFound()),
]
