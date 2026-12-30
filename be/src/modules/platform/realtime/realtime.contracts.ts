/** The prefix of every key and notify channel of the Redis hub when `REALTIME_REDIS_PREFIX` is not declared. */
export const REDIS_DEFAULT_PREFIX = "api-sim:realtime"

/** One stream of frames: what it carries, and whose it is. Two topics are the same when channel, owner and part are. */
export interface RealtimeTopic<Frame extends object> {
    /** The kind of stream, one for each channel. */
    readonly channel: string
    /** The id of the principal it belongs to. */
    readonly owner: string
    /**
     * Only this part of the channel, for a reader who may learn nothing of the rest; all of it when absent. A frame of
     * another part leaves no trace in the stream, not even a gap in its ids.
     */
    readonly part?: string
    /** Only there to tie the topic to its frames; never set. */
    readonly frame?: Frame
}

/** Which readers of one part may get a frame: those of the part named, those of every part, or none. */
export type FramePart =
    { readonly reach: "every" } | { readonly reach: "none" } | { readonly reach: "only"; readonly only: string }

/** Where a client goes on after a lost connection. */
export interface StreamStart {
    /** The id of the last frame it got, its `Last-Event-ID`. */
    readonly after?: string | undefined
}
