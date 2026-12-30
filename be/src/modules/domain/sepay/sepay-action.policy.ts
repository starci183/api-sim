import type { SimulationAction, SimulationContext } from "@modules/platform/simulation-vendor"
import { SepayError, SepayErrorCode } from "./errors/sepay.error"
import type { SepaySkip, SepayState, SepayTransaction } from "./sepay.contracts"
import { paymentCode } from "./sepay-code.policy"
import { webhookPayload } from "./sepay-webhook.policy"
import { sepayTransferSchema } from "./sepay.schema"

const REFERENCE_HEX = 10

/** A refusal of the action, with the sentence the screen shows. */
const refused = (message: string, code: SepayErrorCode = SepayErrorCode.InputInvalid): SepayError =>
    new SepayError({ code, params: { message } })

/** Why the settings keep this transfer from being sent, or null. */
const skipOf = (context: SimulationContext<SepayState>, direction: "in" | "out", code: string | null) => {
    const { eventType, skipWithoutCode } = context.settings.values
    if (eventType !== undefined && eventType !== "all" && eventType !== direction) return "event-type"
    return skipWithoutCode === "true" && code === null ? "no-code" : null
}

const transfer = (input: unknown, context: SimulationContext<SepayState>) => {
    const parsed = sepayTransferSchema.safeParse(input)
    if (!parsed.success)
        throw refused(
            'Send {"amount": a whole number above 0, "content": a text, "accountId"?: a text, "direction"?: "in" or "out"}.',
        )
    const { amount, content, accountId, direction = "in" } = parsed.data
    const { state } = context
    const account =
        accountId === undefined
            ? state.accounts[0]
            : state.accounts.find(({ id, key, accountNumber }) => [id, key, accountNumber].includes(accountId))
    if (!account)
        throw refused(
            `There is no bank account "${accountId ?? ""}" here. Name its shop with "shop", and with "account" the account of a shop that has several.`,
            SepayErrorCode.AccountMissing,
        )
    if (direction === "out" && amount > account.balance)
        throw refused("The account does not hold that much money.", SepayErrorCode.MoneyShort)
    const code = paymentCode(content, context.settings.values.codePrefix ?? "")
    account.balance += direction === "in" ? amount : -amount
    const transaction: SepayTransaction = {
        id: context.nextNumber("transaction", Math.max(state.idsAfter, ...state.transactions.map((row) => row.id))),
        accountId: account.id,
        at: context.now().toISOString(),
        amountIn: direction === "in" ? amount : 0,
        amountOut: direction === "out" ? amount : 0,
        accumulated: account.balance,
        content,
        code,
        reference: `SIM${context.randomHex(REFERENCE_HEX).toUpperCase()}`,
        deliveryId: null,
        skipped: null,
    }
    state.transactions.unshift(transaction)
    let skipped: SepaySkip | null = skipOf(context, direction, code)
    if (skipped === null) {
        transaction.deliveryId = context.emit({
            type: `transfer.${direction}`,
            payload: webhookPayload(account, transaction),
        })
        if (transaction.deliveryId === null) skipped = "no-address"
    }
    transaction.skipped = skipped
    return { deliveryIds: transaction.deliveryId === null ? [] : [transaction.deliveryId], result: transaction }
}

/** What the person at the screen does at SePay: a customer transfers money. */
export const SEPAY_ACTIONS: ReadonlyArray<SimulationAction<SepayState>> = [
    {
        name: "transfers",
        summary: "A customer transfers money to the shop's bank account, and SePay sends the transaction webhook.",
        input: sepayTransferSchema,
        example: { amount: 150_000, content: "DH1003 thanh toan" },
        run: transfer,
    },
]
