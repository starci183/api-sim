/** One call whose bytes, headers and target address the caller has already decided. */
export interface RawRequest {
    /** The absolute URL. */
    readonly url: string
    /** The HTTP method. */
    readonly method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
    /** The headers, sent as given. */
    readonly headers: Readonly<Record<string, string>>
    /** The body, byte for byte. */
    readonly body?: Buffer
    /** The deadline of the whole exchange. */
    readonly timeoutMs: number
    /** The IP address to connect to, so a second name lookup cannot change the target. */
    readonly address: string
}

/** The answer as it came; a redirect is returned, never followed. */
export interface RawAnswer {
    /** The HTTP status. */
    readonly status: number
    /** One value per lower-case header name. */
    readonly headers: Readonly<Record<string, string>>
    /** The first bytes of the body, as text. */
    readonly body: string
}

/** The outbound port for calls that need exact bytes, a pinned address and the raw answer. */
export interface RawSender {
    /** Every IP address of a host name (an IP literal answers itself); rejects when it has none. */
    resolve(hostname: string): Promise<Array<string>>
    /** Sends one call; rejects with an HttpError on a timeout or a network failure. */
    send(request: RawRequest): Promise<RawAnswer>
}
