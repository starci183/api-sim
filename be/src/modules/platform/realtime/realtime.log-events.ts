/** Log events of the realtime hub. */
export enum RealtimeLogEvent {
    /** The Redis of the hub is away: open streams wait, and publishes wait or are dropped. */
    HubLost = "platform.realtime.hub_lost",
    /** It stands again; followed topics are read from where they were. */
    HubBack = "platform.realtime.hub_back",
    /** A frame could not be sent; clients are told to read their state again. */
    PublishLost = "platform.realtime.publish_lost",
    /** A topic could not be set up or read; its client is let go to try again. */
    FollowFailed = "platform.realtime.follow_failed",
}
