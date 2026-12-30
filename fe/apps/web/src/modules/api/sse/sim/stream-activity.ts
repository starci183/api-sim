import { z } from "zod"
import type { SimulationPush } from "@/modules/types"
import { eventStream } from "../clients/event-stream"

/** What a frame must say; a frame of a newer server that says something else is dropped with a report. */
const push: z.ZodType<SimulationPush> = z.object({
    type: z.enum(["call", "delivery", "state", "scenario", "clock", "shops", "settings"]),
    vendor: z.string(),
    shop: z.string(),
})

/** How the activity of the simulator is followed. */
interface ActivityFollow {
    /** Follows this shop and what concerns every shop, and learns nothing of another; all of them when absent. */
    readonly only: string | undefined
    /** Ends the stream. */
    readonly signal: AbortSignal
    /** The stream stands, for the first time or again: what happened before may have been missed. */
    readonly onOpen: () => void
    readonly onPush: (push: SimulationPush) => void
    /** The stream broke; it is asked for again unless the server refused it. */
    readonly report: (problem: string) => void
}

/** Follows `GET /_sim/stream`: every call, webhook, change and setting of the simulator as it happens. */
export const streamActivity = ({ only, signal, onOpen, onPush, report }: ActivityFollow): void => {
    const door = only === undefined ? "/_sim/stream" : `/_sim/stream?only=${encodeURIComponent(only)}`
    eventStream.follow<SimulationPush>(door, {
        signal,
        parse: (data) => push.parse(JSON.parse(data)),
        onOpen,
        onFrame: ({ data }) => {
            onPush(data)
        },
        onError: (error) => {
            if (error.code !== "ERR_FRAME") report(error.message)
        },
    })
}
