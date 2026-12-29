import { z } from "zod"
import type {
    SimulationAppChange,
    SimulationClock,
    SimulationClockMove,
    SimulationLogPage,
    SimulationLogQuery,
    SimulationModeChange,
    SimulationProfile,
    SimulationProfileDraft,
    SimulationRetrySpeed,
    SimulationVendorSummary,
    SimulationVendorView,
} from "@/modules/types"
import { WEBHOOK_WAIT_MS } from "@/modules/config"
import { callSimulation } from "./client"
import { clock, logPage, profile, vendorSummaries, vendorView } from "./schemas"

const ignored = z.unknown()

/** `GET /_sim/vendors`. */
export const getVendors = (): Promise<ReadonlyArray<SimulationVendorSummary>> =>
    callSimulation({ method: "GET", path: "/vendors", answer: vendorSummaries })

/** `GET /_sim/state/:vendor`. */
export const getVendorView = (vendor: string): Promise<SimulationVendorView> =>
    callSimulation({ method: "GET", path: `/state/${encodeURIComponent(vendor)}`, answer: vendorView })

/** `GET /_sim/state/:vendor?shop=`: one vendor as one shop is connected there. */
export const getShopVendorView = (vendor: string, shop: string): Promise<SimulationVendorView> =>
    callSimulation({
        method: "GET",
        path: `/state/${encodeURIComponent(vendor)}?shop=${encodeURIComponent(shop)}`,
        answer: vendorView,
    })

/** `GET /_sim/origins`: the real hosts and the address that replaces each. */
export const getOrigins = (): Promise<Readonly<Record<string, string>>> =>
    callSimulation({ method: "GET", path: "/origins", answer: z.record(z.string(), z.string()) })

/** `PUT /_sim/app/:vendor`. */
export const putApp = (vendor: string, body: SimulationAppChange): Promise<unknown> =>
    callSimulation({ method: "PUT", path: `/app/${encodeURIComponent(vendor)}`, body, answer: ignored })

/** `PUT /_sim/mode/:vendor`. */
export const putMode = (vendor: string, body: SimulationModeChange): Promise<unknown> =>
    callSimulation({ method: "PUT", path: `/mode/${encodeURIComponent(vendor)}`, body, answer: ignored })

/** `PUT /_sim/retry-speed/:vendor`. */
export const putRetrySpeed = (vendor: string, speed: SimulationRetrySpeed): Promise<unknown> =>
    callSimulation({
        method: "PUT",
        path: `/retry-speed/${encodeURIComponent(vendor)}`,
        body: { speed },
        answer: ignored,
    })

/** `POST /_sim/reset` of one vendor. */
export const postReset = (vendor: string): Promise<unknown> =>
    callSimulation({ method: "POST", path: "/reset", body: { vendor }, answer: ignored })

/** `GET /_sim/log`. */
export const getLog = (query: SimulationLogQuery): Promise<SimulationLogPage> => {
    const search = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) search.set(key, String(value))
    return callSimulation({ method: "GET", path: `/log?${search.toString()}`, answer: logPage })
}

/** The log page a cache holds, or nothing when it holds none. */
export const readLogPage = (value: unknown): SimulationLogPage | undefined => logPage.safeParse(value).data

/** `POST /_sim/deliveries/:id/replay`: send one webhook again now; it answers once the app under test did. */
export const postReplay = (id: string): Promise<unknown> =>
    callSimulation({
        method: "POST",
        path: `/deliveries/${encodeURIComponent(id)}/replay`,
        body: {},
        answer: ignored,
        timeoutMs: WEBHOOK_WAIT_MS,
    })

/** `GET /_sim/clock`. */
export const getClock = (): Promise<SimulationClock> => callSimulation({ method: "GET", path: "/clock", answer: clock })

/** `POST /_sim/clock`: move the simulated clock forward, or put it back on this computer's time. It answers once the retries that came due are sent. */
export const postClock = (move: SimulationClockMove): Promise<SimulationClock> =>
    callSimulation({ method: "POST", path: "/clock", body: move, answer: clock, timeoutMs: WEBHOOK_WAIT_MS })

/** `GET /_sim/profiles`. */
export const getProfiles = (): Promise<ReadonlyArray<SimulationProfile>> =>
    callSimulation({ method: "GET", path: "/profiles", answer: z.array(profile) })

/** `POST /_sim/profiles`. */
export const postProfile = (body: SimulationProfileDraft): Promise<SimulationProfile> =>
    callSimulation({ method: "POST", path: "/profiles", body, answer: profile })

/** `PATCH /_sim/profiles/:id`. */
export const patchProfile = (id: string, body: SimulationProfileDraft): Promise<SimulationProfile> =>
    callSimulation({ method: "PATCH", path: `/profiles/${encodeURIComponent(id)}`, body, answer: profile })

/** `DELETE /_sim/profiles/:id`. */
export const deleteProfile = (id: string): Promise<unknown> =>
    callSimulation({ method: "DELETE", path: `/profiles/${encodeURIComponent(id)}`, answer: ignored })
