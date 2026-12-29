/** What the HTTP capability logs. */
export enum HttpLogEvent {
    /** A call to a listener failed after its handler; the connection was answered 500 or cut. */
    ListenerFailed = "http.listener.failed",
}
