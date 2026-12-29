import type { MessageEvent } from "@nestjs/common"
import type { Observable } from "rxjs"
import type { RealtimeTopic, StreamStart } from "./realtime.contracts"

/** Carries frames from the code that made a change to the clients that follow it. */
export interface RealtimeHub {
    /** The frames of one topic from now on, after those the client missed; with a heartbeat while nothing happens. */
    stream<Frame extends object>(topic: RealtimeTopic<Frame>, start?: StreamStart): Observable<MessageEvent>
    /** Sends a frame to every topic of a channel that somebody follows, or followed a short while ago. */
    publishToAll(channel: string, frame: object): void
}
