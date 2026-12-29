import type { SimulationContext, SimulationDeliveryId } from "@modules/platform/simulation-vendor"
import type { GoogleChannel, GoogleState } from "./google.contracts"

/** The public address of a watched resource, as the notices name it. */
export const resourceUri = (resource: string): string => {
    const [kind = "", key = ""] = resource.split(/:(.*)/)
    return kind === "calendar"
        ? `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(key)}/events?alt=json`
        : "https://www.googleapis.com/drive/v3/changes?alt=json"
}

/** Queues one notice of a channel with the next message number. */
export const notice = (
    context: SimulationContext<GoogleState>,
    channel: GoogleChannel,
    state: "sync" | "exists" | "change",
): SimulationDeliveryId => {
    channel.messageNumber += 1
    return context.emit({
        type: `${channel.resource.split(":")[0] ?? ""}.${state}`,
        payload: null,
        url: channel.address,
        headers: {
            "x-goog-channel-id": channel.id,
            ...(channel.token === null ? {} : { "x-goog-channel-token": channel.token }),
            "x-goog-channel-expiration": new Date(channel.expiresAt).toUTCString(),
            "x-goog-resource-id": channel.resourceId,
            "x-goog-resource-uri": resourceUri(channel.resource),
            "x-goog-resource-state": state,
            "x-goog-message-number": String(channel.messageNumber),
        },
    })
}

/** Tells every living channel of a resource that it changed; expired channels are dropped and hear nothing. */
export const notify = (context: SimulationContext<GoogleState>, resource: string): Array<string> => {
    const now = context.now().getTime()
    context.state.channels = context.state.channels.filter((channel) => Date.parse(channel.expiresAt) > now)
    const state = resource.startsWith("calendar:") ? "exists" : "change"
    return context.state.channels
        .filter((channel) => channel.resource === resource)
        .map((channel) => notice(context, channel, state))
        .filter((id): id is string => id !== null)
}
