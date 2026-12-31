/** How a webhook, a log line and a search are read: pure functions the screens of the simulator share. */
import type {
    LogBlock,
    RegisteredHook,
    SimulationDelivery,
    SimulationHeaders,
    SimulationLogEntry,
    SimulationLogKind,
    SimulationLogPage,
    SimulationVendorView,
} from "@/modules/types"

export { fitsTrade, tradeOf, type ShopTrade } from "./trade"
export { currentStep, followedSteps, isPaying, placeToWatch, storiesOf, transferOf, type FollowedStep } from "./story"

/** The last try of a webhook, or nothing while it has none. */
export const lastAttemptOf = (delivery: SimulationDelivery): SimulationDelivery["attempts"][number] | undefined =>
    delivery.attempts.at(-1)

/** The tries still to come, as the server counts them: the planned one and those the schedule has after it. */
export const retriesRemaining = (delivery: SimulationDelivery): number => delivery.retriesLeft

/** The webhook of one vendor whose last try is the newest. */
export const latestDeliveryOf = (deliveries: ReadonlyArray<SimulationDelivery>): SimulationDelivery | undefined =>
    deliveries
        .filter((each) => each.attempts.length > 0)
        .toSorted((a, b) => (lastAttemptOf(a)?.at ?? "").localeCompare(lastAttemptOf(b)?.at ?? ""))
        .at(-1)

/** How long the log may be behind the vendor's own list: both are read again at once and one answers first. */
const LOG_BEHIND_MS = 3000

/**
 * True while a try of a webhook has left and the log has no line of it yet, for the line comes with the app's answer.
 *
 * @param entries The lines of the log held now.
 * @param now The simulated moment; an empty string while it is not read.
 */
const isOnItsWay = (delivery: SimulationDelivery, entries: ReadonlyArray<SimulationLogEntry>, now: string): boolean => {
    const lines = entries.filter((entry) => entry.deliveryId === delivery.id).length
    const tries = delivery.attempts.length
    if (delivery.state === "sending") return tries >= lines
    const last = lastAttemptOf(delivery)
    if (last === undefined || tries <= lines) return false
    return Date.parse(now) - Date.parse(last.at) - last.durationMs < LOG_BEHIND_MS
}

/** The webhooks of these vendors that have left and are not in the log yet, the newest first; none while the vendors are not read. */
export const onTheirWay = (
    views: ReadonlyArray<SimulationVendorView> | undefined,
    entries: ReadonlyArray<SimulationLogEntry>,
    now: string,
): ReadonlyArray<SimulationDelivery> =>
    (views ?? [])
        .flatMap(({ deliveries }) => deliveries.filter((each) => isOnItsWay(each, entries, now)).toReversed())
        .toSorted((a, b) => (lastAttemptOf(b)?.at ?? now).localeCompare(lastAttemptOf(a)?.at ?? now))

/** Headers as lines of text. */
export const headerText = (headers: SimulationHeaders): string =>
    Object.entries(headers)
        .map(([name, value]) => `${name}: ${value}`)
        .join("\n")

/** A JSON value read from a body, or nothing for a body that is not JSON. */
const parsed = (body: string): unknown => {
    try {
        return JSON.parse(body)
    } catch {
        return undefined
    }
}

/** A JSON body laid out; anything else as it came. */
export const laidOut = (body: string): Pick<LogBlock, "code" | "language"> => {
    const value = parsed(body)
    return value === undefined
        ? { code: body, language: "text" }
        : { code: JSON.stringify(value, null, 2), language: "json" }
}

/** The longest search the log door takes. */
export const SEARCH_LENGTH = 200

/** True for two pages of one start of the API, whose numbers can stand together. */
const isSameRun = (held: SimulationLogPage, next: SimulationLogPage): boolean =>
    held.run === next.run && next.last >= held.last

/** The lines held with the ones after them, the oldest dropped over `room`; nothing when the API started anew. */
export const joinedPage = (
    held: SimulationLogPage,
    next: SimulationLogPage,
    room: number,
): SimulationLogPage | undefined =>
    isSameRun(held, next)
        ? { ...next, entries: [...held.entries, ...next.entries].slice(-Math.max(room, held.entries.length)) }
        : undefined

/** The kinds a log line can be of, in the order the filter offers them. */
export const LOG_KINDS: ReadonlyArray<SimulationLogKind> = ["api", "webhook", "control"]

const isRecordValue = (value: unknown): value is Readonly<Record<string, unknown>> =>
    typeof value === "object" && value !== null

/** The registrations in a vendor's own data, its secrets left behind. */
export const registeredHooksOf = (state: unknown): ReadonlyArray<RegisteredHook> => {
    const listed: unknown = isRecordValue(state) ? state.webhooks : undefined
    if (!Array.isArray(listed)) return []
    return listed.flatMap((each: unknown) => {
        if (!isRecordValue(each)) return []
        const { id, type, url, isActive } = each
        const isComplete = typeof id === "string" && typeof type === "string" && typeof url === "string"
        return isComplete ? [{ id, type, url, isActive: isActive === true }] : []
    })
}
