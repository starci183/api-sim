import type { SimulationResponse, SimulationRoute } from "@modules/platform/simulation-vendor"
import type { TiktokState } from "./tiktok.contracts"
import { isProcessing, finishLater } from "./tiktok-finish.policy"

const MEGABYTE = 1_048_576
const CHUNK_MIN = 5 * MEGABYTE
// guess: the maxima come from the reference of the upload call, not from the pages the plan links
const CHUNK_MAX = 64 * MEGABYTE
const CHUNKS_MAX = 1000
const URL_LIFETIME_MS = 60 * 60 * 1000
const RANGE = /^bytes (\d+)-(\d+)\/(\d+)$/

/** Whether a declared file and its chunks follow the rules: a small file goes whole, the last chunk takes the rest. */
export const chunksFit = (videoSize: number, chunkSize: number, count: number): boolean => {
    if (videoSize < CHUNK_MIN) return chunkSize === videoSize && count === 1
    if (chunkSize < CHUNK_MIN || chunkSize > CHUNK_MAX || chunkSize > videoSize) return false
    return count === Math.floor(videoSize / chunkSize) && count <= CHUNKS_MAX
}

const plain = (status: number, headers: Readonly<Record<string, string>> = {}): SimulationResponse => ({
    status,
    headers,
    body: "",
})

/**
 * `PUT` of one chunk to the upload address: 206 while more is to come, 201 at the last byte. Chunks arrive in order.
 * The statuses of a refused chunk (403 expired, 404, 416 wrong range) are guesses.
 */
export const TIKTOK_UPLOAD_ROUTE: SimulationRoute<TiktokState> = {
    method: "PUT",
    pattern: "/upload/video/:id",
    access: "open",
    handle: ({ params, headers, rawBody }, context) => {
        const publish = context.state.publishes.find((candidate) => candidate.id === params.id)
        if (publish?.source !== "FILE_UPLOAD") return plain(404)
        if (context.now().getTime() - Date.parse(publish.at) > URL_LIFETIME_MS) return plain(403)
        const [, first, last, total] = RANGE.exec(headers["content-range"] ?? "")?.map(Number) ?? []
        const received = { "content-range": `bytes 0-${publish.uploadedBytes - 1}/${publish.videoBytes}` }
        if (
            !isProcessing(publish) ||
            first === undefined ||
            last === undefined ||
            total !== publish.videoBytes ||
            first !== publish.uploadedBytes ||
            last >= total ||
            last - first + 1 !== rawBody.length ||
            (last < total - 1 && rawBody.length < CHUNK_MIN)
        )
            return plain(416, received)
        publish.uploadedBytes = last + 1
        const range = { "content-range": `bytes 0-${last}/${total}` }
        if (publish.uploadedBytes < total) return plain(206, range)
        finishLater(context, publish.id)
        return plain(201, range)
    },
}
