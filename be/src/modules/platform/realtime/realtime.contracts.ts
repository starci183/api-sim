/** One stream of frames: what it carries, and whose it is. Two topics are the same when both texts are. */
export interface RealtimeTopic<Frame extends object> {
    /** The kind of stream, one for each channel. */
    readonly channel: string
    /** The id of the principal it belongs to. */
    readonly owner: string
    /** Only there to tie the topic to its frames; never set. */
    readonly frame?: Frame
}

/** Where a client goes on after a lost connection. */
export interface StreamStart {
    /** The id of the last frame it got, its `Last-Event-ID`. */
    readonly after?: string | undefined
}
