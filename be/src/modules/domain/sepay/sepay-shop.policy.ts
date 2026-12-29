import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { carriesToken } from "./sepay-api.policy"
import type { SepayState } from "./sepay.contracts"

type Vendor = Required<SimulationVendor<SepayState>>

/** The API token decides whose call it is. */
export const sepayOwns: Vendor["owns"] = (request, { settings }) =>
    carriesToken(request, settings.values.apiToken ?? "")

/** Each word among the bank accounts is a connection of its own: a token, an address and a secret. */
export const sepayParts: Vendor["parts"] = (shop) => [...new Set(shop.bankAccounts.map(({ connection }) => connection))]

/** The transfers and what each account holds now, for a download. */
export const sepayTell: Vendor["tell"] = ({ accounts, transactions }) => ({
    transactions: transactions.flatMap(({ accountId, amountIn, amountOut, content, at }) => {
        const account = accounts.find(({ id }) => id === accountId)
        if (!account) return []
        const direction = amountIn > 0 ? ("in" as const) : ("out" as const)
        return [{ accountId: account.key, amount: amountIn + amountOut, direction, content, at }]
    }),
    balances: Object.fromEntries(accounts.map(({ key, balance }) => [key, balance])),
})
