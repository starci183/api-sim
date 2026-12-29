/** A bank account of the shop. */
export interface SepayAccount {
    /** A number as text; the API's `since_id` compares it as a number. */
    readonly id: string
    /** What the shop calls the account in the simulator; a transfer may name it by this too. */
    readonly key: string
    /** The shop's own word for the account, the API's `label`. */
    readonly label: string
    /** The short name of the bank, the key of the bank table and the webhook's `gateway`. */
    readonly bank: string
    /** The number the customer transfers to. */
    readonly accountNumber: string
    /** The name the account is registered under. */
    readonly holder: string
    /** A virtual account number under it, or null. */
    readonly subAccount: string | null
    /** Whole VND, changed by every transfer. */
    balance: number
}

/** One transfer. Amounts are whole VND; exactly one of the two is above zero. */
export interface SepayTransaction {
    /** Rises with each transfer. */
    readonly id: number
    /** The `id` of the account that received or paid. */
    readonly accountId: string
    /** The simulated ISO instant of the transfer. */
    readonly at: string
    /** VND received; 0 for money out. */
    readonly amountIn: number
    /** VND paid; 0 for money in. */
    readonly amountOut: number
    /** The balance after this transfer. */
    readonly accumulated: number
    /** The transfer text the customer typed. */
    readonly content: string
    /** The payment code found in the content, or null. */
    readonly code: string | null
    /** The bank reference, `SIM` and random hex. */
    readonly reference: string
    /** The webhook of this transfer; null when none was sent, with the reason in `skipped`. */
    deliveryId: string | null
    /** Why no webhook was sent; null when one was. */
    skipped: SepaySkip | null
}

/** Why a transfer sent no webhook. */
export type SepaySkip = "no-address" | "event-type" | "no-code"

/** Everything the SePay simulator holds. The newest transfer stands first. */
export interface SepayState {
    /** Which bank accounts of the shop these are: those with this connection word. */
    readonly connection: string
    /** The last transaction id before the first transfer here; two connections never count from the same one. */
    readonly idsAfter: number
    /** The accounts of this connection; a transfer that names none goes to the first. */
    accounts: Array<SepayAccount>
    /** Every transfer, the newest first. */
    transactions: Array<SepayTransaction>
    /** The real times, in ms, of the latest API calls, for the limit of two a second. */
    recentCalls: Array<number>
}

/** The setting keys. Toggles hold `true` or `false`. */
export type SepaySettingKey =
    | "apiToken"
    | "authMode" // none | apikey | hmac
    | "webhookApiKey"
    | "webhookSecret"
    | "eventType" // all | in | out
    | "codePrefix"
    | "skipWithoutCode"
    | "retryOnServerError"

/** `POST /_sim/sepay/transfers`: the customer transfers money. Answers the transaction. */
export interface SepayTransferInput {
    /** Whole VND, above zero. */
    readonly amount: number
    /** The transfer text; the payment code is searched in it. */
    readonly content: string
    /** The first account when absent. */
    readonly accountId?: string
    /** `in` when absent. */
    readonly direction?: "in" | "out"
}
