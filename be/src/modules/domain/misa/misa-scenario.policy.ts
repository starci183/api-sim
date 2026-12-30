import type { ScenarioStepAt, ScenarioWords } from "@modules/domain/scenarios"
import type { MisaStore } from "./misa.contracts"
import type { MisaPlace } from "./misa-scenario.contracts"

type Step = ScenarioStepAt<MisaPlace>

// somebody has to make the app send; the callback follows two seconds later
const APP_SENDS_MS = 60_000
const CALLBACK_MS = 15_000

/** The request the app sent last that nobody has booked yet, or null. */
const openRequestOf = ({ requests }: MisaStore): string | null =>
    requests.findLast((request) => request.status === 0)?.id ?? null

/** The app asks for a voucher. */
export const misaAppSends = (title: ScenarioWords): Step => ({
    expect: "call",
    withinMs: APP_SENDS_MS,
    title,
    what: ({ state, since }) => state.requests.some((request) => request.createdAt >= since),
})

/** MISA calls the app back with what came of the request. */
export const misaCallsBack = (title: ScenarioWords): Step => ({
    expect: "call",
    withinMs: CALLBACK_MS,
    title,
    what: ({ state, since }) => state.callbacks.some((callback) => callback.at >= since && !callback.lost),
})

/** The accountant books the newest open request. */
export const misaBooks = (title: ScenarioWords): Step => ({
    do: "book",
    title,
    input: ({ state }) => {
        const orgRefid = openRequestOf(state)
        return orgRefid === null ? null : { orgRefid }
    },
})

/** The accountant refuses the newest open request. */
export const misaRefuses = (title: ScenarioWords, reason: string): Step => ({
    do: "fail-booking",
    title,
    input: ({ state }) => {
        const orgRefid = openRequestOf(state)
        return orgRefid === null ? null : { orgRefid, reason }
    },
})

/** The next request the app sends fails. */
export const misaBreaksNext = (title: ScenarioWords): Step => ({
    do: "next-processing",
    title,
    input: () => ({ outcome: "fail" }),
})
