import { numberFrom } from "@modules/platform/primitives"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { paymentCode } from "./sepay-code.policy"
import type { SepayAccount, SepayState, SepayTransaction } from "./sepay.contracts"
import {
    SEPAY_CODE_PREFIX,
    SEPAY_FIRST_TRANSACTION_ID,
    SEPAY_SAMPLE_SHOP,
    SEPAY_SAMPLE_SUB_ACCOUNTS,
    SEPAY_SEED_TRANSFERS,
    type SepaySeedTransfer,
} from "./sepay.templates"

type Opening = Parameters<SimulationVendor["seed"]>[1]

type Shop = Opening["shop"]

/** A transfer from before, with the key of its account and its moment. */
interface OldTransfer extends Omit<SepaySeedTransfer, "accountId" | "agoMs"> {
    readonly key: string
    readonly at: string
}

const ID_ROOM = 10_000

/**
 * The transaction id a connection counts from. An app that serves several shops tells transfers apart by it, so no two
 * connections share one; it stays below what a 32-bit number holds.
 */
const idsAfter = (shopId: string, part: string): number =>
    shopId === SEPAY_SAMPLE_SHOP && part === ""
        ? SEPAY_FIRST_TRANSACTION_ID - 1
        : (ID_ROOM + Number(numberFrom(5, "sepay-transaction", shopId, part))) * ID_ROOM

/** The account as the bank connected it; its id is a number, the shop's own where that is one of the sample. */
const accountOf = (shop: Shop, account: Shop["bankAccounts"][number], balance: number | undefined): SepayAccount => {
    const subAccount = shop.id === SEPAY_SAMPLE_SHOP ? SEPAY_SAMPLE_SUB_ACCOUNTS[account.id] : undefined
    const isSample = shop.id === SEPAY_SAMPLE_SHOP && /^[12]$/.test(account.id)
    return {
        id: isSample ? account.id : `1${numberFrom(6, "sepay-account", shop.id, account.id)}`,
        key: account.id,
        label: shop.name,
        bank: account.bank,
        accountNumber: account.number,
        holder: account.holder,
        subAccount: subAccount ?? null,
        balance: balance ?? account.balance,
    }
}

/** Shows the bank accounts of the shop as they are now: a balance stays, a removed account goes with its transfers. */
export const sepayDress = (state: SepayState, shop: Shop): void => {
    const old = state.accounts
    state.accounts = shop.bankAccounts
        .filter(({ connection }) => connection === state.connection)
        .map((account) => {
            const plain = accountOf(shop, account, undefined)
            return { ...plain, balance: old.find(({ id }) => id === plain.id)?.balance ?? plain.balance }
        })
    const kept = new Set(state.accounts.map(({ id }) => id))
    state.transactions = state.transactions.filter(({ accountId }) => kept.has(accountId))
}

/** The sample transfers; at the shop a person starts with, whose accounts have other ids, they go by their order. */
const sampleTransfers = (now: Date, shop: Shop): Array<OldTransfer> =>
    SEPAY_SEED_TRANSFERS.map(({ accountId, agoMs, ...transfer }) => ({
        ...transfer,
        key: shop.id === SEPAY_SAMPLE_SHOP ? accountId : (shop.bankAccounts[Number(accountId) - 1]?.id ?? ""),
        at: new Date(now.getTime() - agoMs).toISOString(),
    }))

const toldTransfers = (shopId: string, transfers: Exclude<Opening["content"], "sample">["transactions"]) =>
    transfers.map(({ accountId, amount, direction, content, at }, index): OldTransfer => ({
        key: accountId,
        amountIn: direction === "in" ? amount : 0,
        amountOut: direction === "out" ? amount : 0,
        content,
        code: paymentCode(content, SEPAY_CODE_PREFIX),
        reference: `SIM${numberFrom(10, "sepay-reference", shopId, String(index))}`,
        at,
    }))

/** The bank accounts of one connection and their old transfers, the newest first; none of them sent a webhook. */
export const sepaySeed = (now: Date, { shop, part, content }: Opening): SepayState => {
    const after = idsAfter(shop.id, part)
    const state: SepayState = { connection: part, idsAfter: after, accounts: [], transactions: [], recentCalls: [] }
    sepayDress(state, shop)
    const transfers = content === "sample" ? sampleTransfers(now, shop) : toldTransfers(shop.id, content.transactions)
    for (const { key, ...transfer } of transfers) {
        const account = state.accounts.find((candidate) => candidate.key === key)
        if (!account) continue
        account.balance += transfer.amountIn - transfer.amountOut
        const row: SepayTransaction = {
            ...transfer,
            id: after + state.transactions.length + 1,
            accountId: account.id,
            accumulated: account.balance,
            deliveryId: null,
            skipped: "no-address",
        }
        state.transactions.unshift(row)
    }
    return state
}
