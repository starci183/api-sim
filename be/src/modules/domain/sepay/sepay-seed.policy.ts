import type { SepayAccount, SepayState, SepayTransaction } from "./sepay.contracts"
import {
    SEPAY_FIRST_TRANSACTION_ID,
    SEPAY_SEED_ACCOUNTS,
    SEPAY_SEED_BALANCES,
    SEPAY_SEED_TRANSFERS,
} from "./sepay.templates"

/** The sample shop: two accounts and their recent transfers, the newest first; none of them sent a webhook. */
export const sepaySeed = (now: Date): SepayState => {
    const accounts: Array<SepayAccount> = SEPAY_SEED_ACCOUNTS.map((account) => ({
        ...account,
        balance: SEPAY_SEED_BALANCES[account.id] ?? 0,
    }))
    const transactions = SEPAY_SEED_TRANSFERS.map(({ agoMs, ...transfer }, index): SepayTransaction => {
        const account = accounts.find((candidate) => candidate.id === transfer.accountId)
        const accumulated = (account?.balance ?? 0) + transfer.amountIn - transfer.amountOut
        if (account) account.balance = accumulated
        return {
            ...transfer,
            id: SEPAY_FIRST_TRANSACTION_ID + index,
            at: new Date(now.getTime() - agoMs).toISOString(),
            accumulated,
            deliveryId: null,
            skipped: "no-address",
        }
    })
    return { accounts, transactions: transactions.toReversed(), recentCalls: [] }
}
