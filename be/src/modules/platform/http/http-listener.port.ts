/** One call as it reached a local listener: the exact bytes, lower-case header names. */
export interface InboundCall {
    /** The HTTP method as sent. */
    readonly method: string
    /** The request target: path and query as sent. */
    readonly target: string
    /** One value per lower-case header name. */
    readonly headers: Readonly<Record<string, string>>
    /** The body, byte for byte. */
    readonly rawBody: Buffer
}

/** What a listener writes back. */
export interface InboundAnswer {
    /** The HTTP status. */
    readonly status: number
    /** The response headers. */
    readonly headers: Readonly<Record<string, string>>
    /** The body, byte for byte. */
    readonly body: Buffer
}

/** What one listener needs to start. */
export interface ListenRequest {
    /** The address to bind. */
    readonly host: string
    /** The port; 0 takes a free one. */
    readonly port: number
    /** A larger body is answered 413 and never reaches `onCall`. */
    readonly maxBodyBytes: number
    /** Answers one call. */
    onCall(call: InboundCall): Promise<InboundAnswer>
}

/** A bound listener. */
export interface ListeningServer {
    /** The address it is bound to. */
    readonly address: string
    /** The port it is bound to. */
    readonly port: number
    /** True while it accepts connections. */
    isListening(): boolean
    /** Stops accepting and drops open connections. */
    close(): Promise<void>
}

/** The inbound port for plain HTTP listeners beside the framework's own: paths and bytes stay exactly as the caller sent them. */
export interface HttpListener {
    /** Binds one listener; rejects when the address cannot be bound. */
    listen(request: ListenRequest): Promise<ListeningServer>
}
