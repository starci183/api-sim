/** A part of a channel, for a reader who may learn nothing of the rest. */
export interface TopicPart<Frame extends object> {
    /** Tells two parts of one channel apart. */
    readonly id: string
    /** True for a frame of this part; any other leaves no trace in the stream, not even a gap in its ids. */
    takes(frame: Frame): boolean
}

/** One stream of frames: what it carries, and whose it is. Two topics are the same when channel, owner and part are. */
export interface RealtimeTopic<Frame extends object> {
    /** The kind of stream, one for each channel. */
    readonly channel: string
    /** The id of the principal it belongs to. */
    readonly owner: string
    /** Only this part of the channel; all of it when absent. */
    readonly part?: TopicPart<Frame>
    /** Only there to tie the topic to its frames; never set. */
    readonly frame?: Frame
}

/** Where a client goes on after a lost connection. */
export interface StreamStart {
    /** The id of the last frame it got, its `Last-Event-ID`. */
    readonly after?: string | undefined
}
