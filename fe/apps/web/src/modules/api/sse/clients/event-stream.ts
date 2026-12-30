import { createEventStream, type EventStream } from "@starci/event-stream"
import { authClient } from "@/modules/auth"
import { readerToken } from "@/modules/reader"

/** The longest wait before the stream is asked for again. */
const LONGEST_WAIT_MS = 5000

/** The one event-stream client of the app, on this origin as every read of the control API, for the signed-in reader. */
export const eventStream: EventStream = createEventStream({
    getToken: readerToken,
    refreshToken: () => authClient.refreshAccessToken(),
    retry: { maxMs: LONGEST_WAIT_MS },
})
