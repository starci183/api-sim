import type { SimulationContext, SimulationDeliveryId } from "@modules/platform/simulation-vendor"
import type { HaravanStore } from "./haravan.contracts"

/** What a notice carries for the engine: the bytes of its body and whose secret signs them. */
export interface HaravanNotice {
    /** The resource, unwrapped. */
    readonly body: unknown
    /** `app` for a subscribed app, `shop` for the shop's own webhook. */
    readonly signer: "app" | "shop"
}

/** The topics a subscribed app hears of. */
export const HARAVAN_TOPICS: ReadonlyArray<string> = [
    "orders/create",
    "orders/updated",
    "orders/paid",
    "orders/cancelled",
    "orders/fulfilled",
    "customers/create",
    "customers/update",
    "products/update",
    "shop/update",
    "app/uninstalled",
]

/** Queues one notice; the resource is copied, so a later change does not reach a retry. */
export const emitNotice = (
    context: SimulationContext<HaravanStore>,
    topic: string,
    resource: unknown,
): SimulationDeliveryId => {
    const signer = context.state.subscription === null ? "shop" : "app"
    const notice: HaravanNotice = { body: structuredClone(resource), signer }
    return context.emit({
        type: topic,
        payload: notice,
        headers: { "x-haravan-topic": topic, "x-haravan-org-id": String(context.state.orgId) },
    })
}

/** The delivery ids of the notices that were queued, one per topic, in this order. */
export const emitNotices = (
    context: SimulationContext<HaravanStore>,
    topics: ReadonlyArray<string>,
    resource: unknown,
): Array<string> =>
    topics.map((topic) => emitNotice(context, topic, resource)).filter((id): id is string => id !== null)
