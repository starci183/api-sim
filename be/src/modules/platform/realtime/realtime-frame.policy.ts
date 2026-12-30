import type { FramePart, RealtimeTopic } from "./realtime.contracts"

/** How many frames a topic keeps for a client that comes back. */
export const KEPT_FRAMES = 500
/** How many streams one owner may hold open on one replica, over all parts of a channel; one more ends the oldest. */
export const MOST_CLIENTS = 50
/** How long a topic nobody follows is kept, so that a lost connection resumes. */
export const KEPT_FOR_MS = 300_000
/** Shorter than the idle limit of a proxy in front of the API. */
export const HEARTBEAT_MS = 15_000
/** What a client waits before its first try to come back. */
export const RETRY_MS = 1000

/** A topic within its channel: who it belongs to and which part, as the text both hubs key it by. */
export const memberOf = ({ owner, part }: RealtimeTopic<object>): string =>
    JSON.stringify(part === undefined ? [owner] : [owner, part])

/** Whose streams are counted together: a client names the part itself, so a count for each part would be no limit. */
export const holderOf = ({ channel, owner }: RealtimeTopic<object>): string => JSON.stringify([channel, owner])

/** True when a topic gets a frame: the whole channel every one, a part only those that are its own or everyone's. */
export const takesFrame = (topicPart: string | undefined, part: FramePart): boolean =>
    topicPart === undefined || part.reach === "every" || (part.reach === "only" && part.only === topicPart)

/** The id a client resumes after: the run of its topic and the place in it. */
export const idOf = (run: string, place: number): string => `${run}.${place}`

/** The place an id of this run names; 0, so all that is kept, for an id of another run or none it can read. */
export const placeAfter = (run: string, after: string): number => {
    const prefix = `${run}.`
    const place = after.startsWith(prefix) ? Number(after.slice(prefix.length)) : 0
    return Number.isNaN(place) ? 0 : place
}
