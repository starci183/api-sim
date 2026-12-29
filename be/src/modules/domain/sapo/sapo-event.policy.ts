import type { SimulationContext, SimulationDeliveryId } from "@modules/platform/simulation-vendor"
import type { SapoStore, SapoWebhook } from "./sapo.contracts"

/** What a notice carries for the engine: the bytes of its body and whose secret signs them. */
export interface SapoNotice {
    /** The resource, unwrapped. */
    readonly body: unknown
    /** Whose webhook it is. */
    readonly owner: SapoWebhook["owner"]
}

/**
 * Sends the resource to every webhook made for this topic, each to its own address. The resource is copied, so a later
 * change does not reach a try made later. Answers the delivery ids.
 */
export const emitTopic = (context: SimulationContext<SapoStore>, topic: string, resource: unknown): Array<string> =>
    context.state.webhooks
        .filter((webhook) => webhook.topic === topic)
        .map((webhook): SimulationDeliveryId => {
            const notice: SapoNotice = { body: structuredClone(resource), owner: webhook.owner }
            return context.emit({ type: topic, payload: notice, url: webhook.address })
        })
        .filter((id): id is string => id !== null)

/** The same for several topics, in this order. */
export const emitTopics = (
    context: SimulationContext<SapoStore>,
    topics: ReadonlyArray<string>,
    resource: unknown,
): Array<string> => topics.flatMap((topic) => emitTopic(context, topic, resource))
