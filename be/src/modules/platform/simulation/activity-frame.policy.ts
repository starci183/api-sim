import { isRecord } from "@modules/platform/primitives"
import type { DeliveryFrame, DeliveryStage, SimActivityFrame, StateFrame } from "@modules/platform/sim-activity"
import type { SimulationShop } from "@modules/platform/simulation-vendor"
import { shopOfConnection } from "./connection.policy"
import type { SimulationLogEntry } from "./simulation-view.contracts"
import type { StoredDelivery } from "./simulation-runtime.contracts"

const CLOCK = "/_sim/clock"
const RESET = "/_sim/reset"
const SHOPS = /^\/_sim\/shops(\/|$)/
const WORLD = /^\/_sim\/world(\/|$)/
const SETTINGS = /^\/_sim\/(app|mode|retry-speed)\//

const STAGES: Readonly<Record<StoredDelivery["state"], DeliveryStage>> = {
    sending: "sending",
    delivered: "answered",
    failed: "failed",
    waiting: "waiting",
}

type Place = Pick<SimulationLogEntry, "vendor" | "shop">

/** What a line of a control change says; an action of a vendor tells of itself, for only it knows what it made. */
const controlFrames = (target: string, { vendor, shop }: Place): ReadonlyArray<SimActivityFrame> => {
    if (SETTINGS.test(target)) return [{ type: "settings", vendor, shop }]
    if (target === CLOCK) return [{ type: "clock", vendor, shop }]
    if (SHOPS.test(target)) return [{ type: "shops", vendor, shop }]
    if (WORLD.test(target))
        return [
            { type: "shops", vendor, shop },
            { type: "clock", vendor: "", shop: "" },
        ]
    if (target !== RESET) return []
    const reset: StateFrame = { type: "state", vendor, shop, what: "reset", id: null }
    return shop === "" ? [reset, { type: "clock", vendor: "", shop: "" }] : [reset]
}

/** The frames of one masked line of the log. A webhook has none here: its delivery tells where it stands. */
export const lineFrames = (line: SimulationLogEntry): ReadonlyArray<SimActivityFrame> => {
    const { vendor, shop, method, target, status } = line
    if (line.kind === "webhook") return []
    if (line.kind === "control") return controlFrames(target, line)
    const path = target.split("?", 1)[0] ?? ""
    const call: SimActivityFrame = { type: "call", vendor, shop, method, path, status }
    // Any call but a read may have changed what the vendor keeps.
    return method === "GET" ? [call] : [call, { type: "state", vendor, shop, what: "call", id: null }]
}

/**
 * What those who follow another shop of the same account are told when its list of shops or people changed: a stream of one
 * shop carries nothing of the others. What belongs to nobody is told to everybody.
 */
export const ownerFrames = (
    shops: ReadonlyArray<SimulationShop>,
    ownerId: string | undefined,
): Array<SimActivityFrame> =>
    ownerId === undefined
        ? [{ type: "shops", vendor: "", shop: "" }]
        : shops.filter((shop) => shop.ownerId === ownerId).map(({ id }) => ({ type: "shops", vendor: "", shop: id }))

/** Where a delivery stands after a try. */
export const deliveryFrame = (delivery: StoredDelivery): DeliveryFrame => {
    const last = delivery.attempts.at(-1)
    return {
        type: "delivery",
        id: delivery.id,
        vendor: delivery.vendor,
        shop: shopOfConnection(delivery.connection),
        stage: STAGES[delivery.state],
        status: last?.status ?? null,
        durationMs: last?.durationMs ?? null,
        attempt: delivery.attempts.length,
    }
}

/** A try that is about to leave. */
export const sendingFrame = (delivery: StoredDelivery): DeliveryFrame => ({
    ...deliveryFrame(delivery),
    stage: "sending",
    status: null,
    durationMs: null,
    attempt: delivery.attempts.length + 1,
})

/** What an action of a vendor did; the id is that of the thing it made, when its answer has one. */
export const actionFrame = (place: Place, what: string, result: unknown): StateFrame => {
    const id = isRecord(result) ? result.id : null
    return { type: "state", ...place, what, id: typeof id === "string" || typeof id === "number" ? String(id) : null }
}
