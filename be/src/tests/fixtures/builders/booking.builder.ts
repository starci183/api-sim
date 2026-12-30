/** The calls the Booking.com specs share. */
import type { StoryStage } from "@tests/fixtures/builders/story.builder"
import type {
    HarnessAnswer,
    HarnessRequest,
    SimulationHarness,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { eachInOrder, isRecord } from "@modules/platform/primitives"

/** One member of an answer or of the data. */
export const memberOf = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found.at(Number(name))
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

/** A token call with the shop's own id and secret. */
export const tokenCall = (sim: SimulationHarness, secret?: string): Promise<HarnessAnswer> =>
    sim.call("POST", "/token-based-authentication/exchange", {
        json: { client_id: sim.settings.values.clientId, client_secret: secret ?? sim.settings.values.clientSecret },
    })

/** A token of the shop, given as the call gives it. */
export const tokenOf = async (sim: SimulationHarness): Promise<string> =>
    String(memberOf((await tokenCall(sim)).json, "jwt"))

/** A call of the app, its token added. */
export type AppCall = (method: "GET" | "POST" | "PUT", path: string, init?: HarnessRequest) => Promise<HarnessAnswer>

/** Calls with a fresh token. */
export const asApp = async (sim: SimulationHarness): Promise<AppCall> => {
    const authorization = `Bearer ${await tokenOf(sim)}`
    return (method, path, init = {}) => sim.call(method, path, { ...init, headers: { authorization, ...init.headers } })
}

/** The property id of the shop. */
export const propertyOf = (sim: SimulationHarness): number => Number(memberOf(sim.state, "propertyId"))

const ACKS = [
    ["/hotels/ota/OTA_HotelResNotif", "OTA_HotelResNotifRS", "HotelReservations", "HotelReservation"],
    ["/hotels/ota/OTA_HotelResModifyNotif", "OTA_HotelResModifyNotifRS", "HotelResModifies", "HotelResModify"],
] as const

/** Fetches both queues and acknowledges what they hold. */
const acknowledgeAll = (call: AppCall): Promise<void> =>
    eachInOrder(ACKS, async ([path, root, list, item]) => {
        const { text } = await call("GET", path)
        const ids = [...text.matchAll(/ResID_Value="(\d{10})"/g)].map(([, id]) => id)
        if (ids.length === 0) return
        const named = ids.map(
            (id) =>
                `<${item}><ResGlobalInfo><HotelReservationIDs><HotelReservationID ResID_Value="${id}"/>` +
                `</HotelReservationIDs></ResGlobalInfo></${item}>`,
        )
        await call("POST", path, { body: `<${root}><${list}>${named.join("")}</${list}></${root}>` })
    })

const listOf = (value: unknown): ReadonlyArray<unknown> => (Array.isArray(value) ? value : [])

/** Answers every conversation where the guest spoke last, and every review without a reply. */
const answerAll = async (sim: SimulationHarness, call: AppCall): Promise<void> => {
    const property = propertyOf(sim)
    const unanswered = listOf(memberOf(sim.state, "conversations")).filter(
        (conversation) => memberOf(conversation, "messages", -1, "from") === "guest",
    )
    await eachInOrder(unanswered, async (conversation) => {
        const id = String(memberOf(conversation, "id"))
        await call("POST", `/messaging/properties/${property}/conversations/${id}`, {
            json: { message: { content: "Hello" } },
        })
    })
    const open = listOf(memberOf(sim.state, "reviews")).filter(
        (review) => memberOf(review, "reply") === null && memberOf(review, "content") !== null,
    )
    await eachInOrder(open, async (review) => {
        const id = String(memberOf(review, "id"))
        await call("POST", `/review-api/properties/${property}/reviews/${id}`, { json: { reply: "Thank you" } })
    })
}

/** An app that polls, as one must at Booking.com: it keeps its token and does its round whenever a story is quiet. */
export const pollingApp = (story: StoryStage): (() => Promise<void>) => {
    let signedIn: AppCall | null = null
    return async () => {
        const sim = story.at("booking")
        if (!sim) return
        signedIn ??= await asApp(sim)
        await acknowledgeAll(signedIn)
        await answerAll(sim, signedIn)
    }
}
