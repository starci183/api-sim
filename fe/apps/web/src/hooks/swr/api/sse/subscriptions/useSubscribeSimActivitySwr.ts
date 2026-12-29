import { useDeferredValue } from "react"
import { useSWRConfig } from "swr"
import useSWRSubscription, { type SWRSubscriptionResponse } from "swr/subscription"
import { useLiveLinkStore } from "@/hooks/zustand/live-link"
import { useShopScopeStore } from "@/hooks/zustand/shop-scope"
import { streamActivity } from "@/modules/api/sse/sim/stream-activity"
import type { SimulationPush, SimulationPushType } from "@/modules/types"
import { GET_SIM_ACTIONS_SWR_KEY } from "../../rest/queries/useGetSimActionsSwr"
import { GET_SIM_CLOCK_SWR_KEY } from "../../rest/queries/useGetSimClockSwr"
import { GET_SIM_CONSENT_SWR_KEY } from "../../rest/queries/useGetSimConsentSwr"
import { GET_SIM_LOG_LINE_SWR_KEY } from "../../rest/queries/useGetSimLogLineSwr"
import { GET_SIM_LOG_SWR_KEY } from "../../rest/queries/useGetSimLogSwr"
import { GET_SIM_ORIGINS_SWR_KEY } from "../../rest/queries/useGetSimOriginsSwr"
import { GET_SIM_PROFILES_SWR_KEY } from "../../rest/queries/useGetSimProfilesSwr"
import { GET_SIM_SHOPS_SWR_KEY } from "../../rest/queries/useGetSimShopsSwr"
import { GET_SIM_STORY_RUNS_SWR_KEY } from "../../rest/queries/useGetSimStoryRunsSwr"
import { GET_SIM_VENDOR_VIEW_SWR_KEY } from "../../rest/queries/useGetSimVendorViewSwr"
import { GET_SIM_VENDORS_SWR_KEY } from "../../rest/queries/useGetSimVendorsSwr"
import { GET_SIM_VIEWS_SWR_KEY } from "../../rest/queries/useGetSimViewsSwr"

/** The cache key of this subscription. */
export const SUBSCRIBE_SIM_ACTIVITY_SWR_KEY = "SUBSCRIBE_SIM_ACTIVITY_SWR_KEY"

/** Every read the stream keeps fresh. */
const ALL_READS: ReadonlySet<string> = new Set([
    GET_SIM_ACTIONS_SWR_KEY,
    GET_SIM_CLOCK_SWR_KEY,
    GET_SIM_CONSENT_SWR_KEY,
    GET_SIM_LOG_LINE_SWR_KEY,
    GET_SIM_LOG_SWR_KEY,
    GET_SIM_ORIGINS_SWR_KEY,
    GET_SIM_PROFILES_SWR_KEY,
    GET_SIM_SHOPS_SWR_KEY,
    GET_SIM_STORY_RUNS_SWR_KEY,
    GET_SIM_VENDOR_VIEW_SWR_KEY,
    GET_SIM_VENDORS_SWR_KEY,
    GET_SIM_VIEWS_SWR_KEY,
])

const VIEWS = [GET_SIM_VENDOR_VIEW_SWR_KEY, GET_SIM_VIEWS_SWR_KEY]

/** The reads each push makes old. */
const STALE_READS: Readonly<Record<SimulationPushType, ReadonlySet<string>>> = {
    call: new Set([GET_SIM_LOG_SWR_KEY, GET_SIM_CONSENT_SWR_KEY]),
    delivery: new Set([GET_SIM_LOG_SWR_KEY, ...VIEWS]),
    state: new Set([GET_SIM_LOG_SWR_KEY, GET_SIM_CONSENT_SWR_KEY, ...VIEWS]),
    scenario: new Set([GET_SIM_LOG_SWR_KEY, GET_SIM_STORY_RUNS_SWR_KEY]),
    clock: new Set([GET_SIM_CLOCK_SWR_KEY, GET_SIM_LOG_SWR_KEY, ...VIEWS]),
    settings: new Set([GET_SIM_LOG_SWR_KEY, GET_SIM_VENDORS_SWR_KEY, ...VIEWS]),
    shops: ALL_READS,
}

/** The parts of a key that name a vendor and a shop, by their number. */
interface KeyPlace {
    readonly vendor?: number
    readonly shop: number
}

/** Where a key names its vendor and its shop; a read that is not here is about all of them. */
const PLACES: Readonly<Record<string, KeyPlace>> = {
    [GET_SIM_LOG_SWR_KEY]: { vendor: 1, shop: 5 },
    [GET_SIM_VENDOR_VIEW_SWR_KEY]: { vendor: 1, shop: 2 },
    [GET_SIM_VIEWS_SWR_KEY]: { vendor: 1, shop: 2 },
    [GET_SIM_CONSENT_SWR_KEY]: { vendor: 1, shop: 2 },
    [GET_SIM_VENDORS_SWR_KEY]: { shop: 1 },
    [GET_SIM_STORY_RUNS_SWR_KEY]: { shop: 1 },
}

/** The key a hook gave its read: a name alone, or a name and what it asks for. */
const partsOf = (key: unknown): ReadonlyArray<string> => (Array.isArray(key) ? key.map(String) : [String(key)])

/** True unless both name one and it is another: a part left empty, or `all`, means every one. */
const isSame = (part: string | undefined, named: string): boolean =>
    named === "" || part === undefined || part === "" || part === "all" || part.split(",").includes(named)

/** True for a read that one of the pushes has made old. */
const isStale = (key: unknown, pushes: ReadonlyArray<SimulationPush>): boolean => {
    const parts = partsOf(key)
    const [name = ""] = parts
    const place = PLACES[name]
    return pushes.some(
        (push) =>
            STALE_READS[push.type].has(name) &&
            (place?.vendor === undefined || isSame(parts[place.vendor], push.vendor)) &&
            (place === undefined || isSame(parts[place.shop], push.shop)),
    )
}

/**
 * Reads what a push made old at once, and what came in while that read was on its way together after it: one deed at a
 * vendor makes four or five pushes, and a read that is asked for anew loses the answer it was waiting for.
 */
const readInTurn = (
    read: (pushes: ReadonlyArray<SimulationPush>) => Promise<unknown>,
): ((push: SimulationPush) => void) => {
    let pushes: ReadonlyArray<SimulationPush> = []
    let isReading = false
    const pass = async (): Promise<void> => {
        isReading = pushes.length > 0
        if (!isReading) return
        const reading = read(pushes)
        pushes = []
        await Promise.allSettled([reading])
        await pass()
    }
    return (push) => {
        pushes = [...pushes, push]
        if (!isReading) void pass()
    }
}

/**
 * The one subscription of the app: every read of the simulator is read again when a push says it is old, and all of
 * them when the stream opens, which closes the gap a broken stream leaves. A hidden tab lets its stream go, for a
 * browser gives one site six connections and a stream holds one of them; it catches up when it is looked at again.
 * A tab opened for one shop follows that shop alone, and none when there is no such shop.
 */
export const useSubscribeSimActivitySwr = (isNeeded: boolean): SWRSubscriptionResponse<null, Error> => {
    const { mutate } = useSWRConfig()
    // Not in the first render of a new cache: under the strict mode of React the effect of this hook runs again before the
    // cache around it is set up again, and swr/subscription then finds none.
    const isFollowing = useDeferredValue(isNeeded, false)
    const only = useShopScopeStore((scope) => scope.only)
    const isScopeKnown = useShopScopeStore((scope) => scope.isAddressRead && !scope.isOnlyUnknown)
    const key = isFollowing && isScopeKnown ? ([SUBSCRIBE_SIM_ACTIVITY_SWR_KEY, only ?? ""] as const) : null
    return useSWRSubscription<null, Error, typeof key>(key, () => {
        const link = useLiveLinkStore.getState()
        const onPush = readInTurn((pushes) => mutate((key) => isStale(key, pushes)))
        let following: AbortController | undefined
        const leave = (): void => {
            if (following === undefined) return
            following.abort()
            following = undefined
            link.rest()
        }
        const follow = (): void => {
            if (following !== undefined) return
            following = new AbortController()
            streamActivity({
                only: only ?? undefined,
                signal: following.signal,
                onOpen: () => {
                    const opening = link.open()
                    void mutate((key) => ALL_READS.has(partsOf(key)[0] ?? "")).finally(() => link.catchUp(opening))
                },
                onPush,
                report: link.lose,
            })
        }
        const look = (): void => (document.visibilityState === "hidden" ? leave() : follow())
        document.addEventListener("visibilitychange", look)
        look()
        return () => {
            document.removeEventListener("visibilitychange", look)
            leave()
        }
    })
}
