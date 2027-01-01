import { useDeferredValue } from "react"
import { unstable_serialize, useSWRConfig, type Arguments } from "swr"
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
import { useGetSimViewerSwr } from "../../rest/queries/useGetSimViewerSwr"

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
])

/** The reads each push makes old. */
const STALE_READS: Readonly<Record<SimulationPushType, ReadonlySet<string>>> = {
    call: new Set([GET_SIM_LOG_SWR_KEY, GET_SIM_CONSENT_SWR_KEY]),
    delivery: new Set([GET_SIM_LOG_SWR_KEY, GET_SIM_VENDOR_VIEW_SWR_KEY]),
    state: new Set([GET_SIM_LOG_SWR_KEY, GET_SIM_CONSENT_SWR_KEY, GET_SIM_VENDOR_VIEW_SWR_KEY]),
    scenario: new Set([GET_SIM_LOG_SWR_KEY, GET_SIM_STORY_RUNS_SWR_KEY]),
    clock: new Set([GET_SIM_CLOCK_SWR_KEY, GET_SIM_LOG_SWR_KEY, GET_SIM_VENDOR_VIEW_SWR_KEY]),
    settings: new Set([GET_SIM_LOG_SWR_KEY, GET_SIM_VENDORS_SWR_KEY, GET_SIM_VENDOR_VIEW_SWR_KEY]),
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
    [GET_SIM_CONSENT_SWR_KEY]: { vendor: 1, shop: 2 },
    [GET_SIM_VENDORS_SWR_KEY]: { shop: 1 },
    [GET_SIM_STORY_RUNS_SWR_KEY]: { shop: 1 },
}

/** The key a hook gave its read: a name alone, or a name and what it asks for. */
const partsOf = (key: unknown): ReadonlyArray<string> => (Array.isArray(key) ? key.map(String) : [String(key)])

/** True unless both name one and it is another: a part left empty, or `all`, means every one. */
const isSame = (part: string | undefined, named: string): boolean =>
    named === "" || part === undefined || part === "" || part === "all" || part === named

/** True for a read that the push has made old. */
const isStale = (key: Arguments, push: SimulationPush): boolean => {
    const parts = partsOf(key)
    const [name = ""] = parts
    const place = PLACES[name]
    return (
        STALE_READS[push.type].has(name) &&
        (place?.vendor === undefined || isSame(parts[place.vendor], push.vendor)) &&
        (place === undefined || isSame(parts[place.shop], push.shop))
    )
}

/** Reads a key again and answers once it has been read by a call that left after this one was asked for. */
type ReadAgain = (key: Arguments) => Promise<unknown>

/**
 * Gives each key a turn of its own: one read under way and one waiting, which stands for all that changed meanwhile. So a
 * slow read holds back only itself. The waiting one does not overtake, for a read that is asked for anew loses the
 * answer it was waiting for, and changes that come faster than the server answers would leave the screen standing still.
 */
const readInTurn = (read: ReadAgain): ReadAgain => {
    const underWay = new Map<string, Promise<unknown>>()
    const waiting = new Map<string, Promise<unknown>>()
    return (key) => {
        const id = unstable_serialize(key)
        const start = async (): Promise<void> => {
            waiting.delete(id)
            const reading = Promise.allSettled([read(key)])
            underWay.set(id, reading)
            await reading
            underWay.delete(id)
        }
        // Asked first: between the end of one read and the start of the next, only the waiting one is known.
        const asked = waiting.get(id)
        if (asked !== undefined) return asked
        const before = underWay.get(id)
        if (before === undefined) return start()
        const next = before.then(start)
        waiting.set(id, next)
        return next
    }
}

/** A filter for `mutate`, the one way to see the keys of the cache: it notes those that are meant and has none read. */
const noteKeys =
    (keys: Array<Arguments>, isMeant: (key: Arguments) => boolean) =>
    (key?: Arguments): boolean => {
        if (isMeant(key)) keys.push(key)
        return false
    }

/**
 * The one subscription of the app: every read of the simulator is read again when a push says it is old, and all of
 * them when the stream opens, which closes the gap a broken stream leaves. A hidden tab lets its stream go, for a
 * browser gives one site six connections and a stream holds one of them; it catches up when it is looked at again.
 * A tab opened for one shop follows that shop alone, and none when there is no such shop. Where each person has their own
 * shops, every tab follows the one it has on screen.
 */
export const useSubscribeSimActivitySwr = (isNeeded: boolean): SWRSubscriptionResponse<null, Error> => {
    const { mutate } = useSWRConfig()
    // Not in the first render of a new cache: under the strict mode of React the effect of this hook runs again before the
    // cache around it is set up again, and swr/subscription then finds none.
    const isFollowing = useDeferredValue(isNeeded, false)
    const viewer = useGetSimViewerSwr(isNeeded)
    const isShared = viewer.data?.isShared === true
    const only = useShopScopeStore((scope) => scope.only ?? (isShared ? null : scope.chosen))
    const isAddressKnown = useShopScopeStore((scope) => scope.isAddressRead && !scope.isOnlyUnknown)
    const isScopeKnown = isAddressKnown && !viewer.isLoading && (isShared || only !== null)
    const key = isFollowing && isScopeKnown ? ([SUBSCRIBE_SIM_ACTIVITY_SWR_KEY, only ?? ""] as const) : null
    return useSWRSubscription<null, Error, typeof key>(key, () => {
        const link = useLiveLinkStore.getState()
        const readAgain = readInTurn((key) => mutate(key))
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
                    const keys: Array<Arguments> = []
                    void mutate(noteKeys(keys, (key) => ALL_READS.has(partsOf(key)[0] ?? "")))
                    void Promise.all(keys.map((key) => readAgain(key))).finally(() => link.catchUp(opening))
                },
                onPush: (push) => {
                    const keys: Array<Arguments> = []
                    void mutate(noteKeys(keys, (key) => isStale(key, push)))
                    for (const key of keys) void readAgain(key)
                },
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
