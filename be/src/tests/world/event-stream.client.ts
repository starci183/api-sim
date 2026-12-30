/** One event as it came over the wire. */
export interface ReceivedEvent {
    /** The id to resume after; empty when the event had none. */
    readonly id: string
    /** `message` for a frame, or the name the server gave the event. */
    readonly event: string
    /** What it carries, as the text that came. */
    readonly data: string
}

/** An open stream and all it brought so far, the oldest first. */
export interface OpenStream {
    /** The status the door answered. */
    readonly status: number
    /** What says that something changed. */
    frames(): ReadonlyArray<ReceivedEvent>
    /** What only says that the stream lives. */
    heartbeats(): ReadonlyArray<ReceivedEvent>
    /** True once the connection is over, whoever ended it. */
    isOver(): boolean
    /** Drops the connection, as a client that goes away does. */
    close(): void
}

/** How a client opens a stream. */
export interface StreamCall {
    /** The access token of an account; none for a stranger. */
    readonly token?: string
    /** The id of the last event it got. */
    readonly after?: string
    /** The one shop to follow; every one when absent. */
    readonly only?: string
}

const eventOf = (block: string): ReceivedEvent => {
    const fields = new Map(
        block.split("\n").map((line): [string, string] => {
            const [name = "", ...rest] = line.split(":")
            return [name.trim(), rest.join(":").trim()]
        }),
    )
    return { id: fields.get("id") ?? "", event: fields.get("event") ?? "message", data: fields.get("data") ?? "" }
}

const readInto = async (body: ReadableStream<Uint8Array>, events: Array<ReceivedEvent>): Promise<void> => {
    const decoder = new TextDecoder()
    let text = ""
    for await (const chunk of body) {
        text += decoder.decode(chunk, { stream: true })
        const blocks = text.split("\n\n")
        text = blocks.pop() ?? ""
        for (const block of blocks) if (block.trim() !== "") events.push(eventOf(block.trim()))
    }
}

/** Opens a stream of server-sent events over a connection of its own and keeps what it brings. */
export const openEventStream = async (door: string, { token, after, only }: StreamCall = {}): Promise<OpenStream> => {
    const connection = new AbortController()
    const url = only === undefined ? door : `${door}?only=${encodeURIComponent(only)}`
    const { ok, status, body } = await fetch(url, {
        signal: connection.signal,
        headers: {
            accept: "text/event-stream",
            ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
            ...(after === undefined ? {} : { "last-event-id": after }),
        },
    })
    const events: Array<ReceivedEvent> = []
    const end = { reached: !ok || body === null }
    if (ok && body)
        void Promise.allSettled([readInto(body, events)]).then(() => {
            end.reached = true
        })
    return {
        status,
        frames: () => events.filter(({ event }) => event === "message"),
        heartbeats: () => events.filter(({ event }) => event === "heartbeat"),
        isOver: () => end.reached,
        close: () => {
            connection.abort()
        },
    }
}
