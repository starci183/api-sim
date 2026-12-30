import { isRecord } from "@modules/platform/primitives"
import type { SimulationContext, SimulationVendor } from "@modules/platform/simulation-vendor"
import type { SepayState } from "./sepay.contracts"

/** The state with what the app said to the webhook of each transaction, by the transaction's id. */
export type SepayHeardState = SepayState & {
    /** True where the app accepted the webhook. */
    webhookAccepted?: Record<string, boolean>
}

/** Keeps whether the app accepted the webhook of a transaction: API v2 tells it as `webhook_success`. */
export const sepayHeard = (
    { event, verdict }: Parameters<NonNullable<SimulationVendor["webhookTried"]>>[0],
    context: SimulationContext<SepayState>,
): void => {
    if (!isRecord(event.payload) || typeof event.payload.id !== "number") return
    const state: SepayHeardState = context.state
    state.webhookAccepted = { ...state.webhookAccepted, [String(event.payload.id)]: verdict.ok }
}
