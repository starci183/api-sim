import type { SimulationContext, SimulationRequest, SimulationResponse } from "@modules/platform/simulation-vendor"
import type { GoogleChannel, GoogleState } from "./google.contracts"
import { googleEmpty, googleError, googleNotFound, googleOk } from "./google-answer.policy"
import { jsonBody } from "./google-body.policy"
import { notice, resourceUri } from "./google-notice.policy"
import { sha256Url } from "./google-secret.policy"
import { googleStopSchema, googleWatchSchema, type GoogleWatchBody } from "./google.schema"

const DAY_SECONDS = 24 * 60 * 60
// Calendar gives a week by default, Drive changes an hour; both end a week out at most
const CALENDAR_SECONDS = 7 * DAY_SECONDS
const DRIVE_SECONDS = 3600
const RESOURCE_LENGTH = 27

const endOf = (body: GoogleWatchBody, resource: string, now: number): number => {
    const usual = resource.startsWith("calendar:") ? CALENDAR_SECONDS : DRIVE_SECONDS
    const asked =
        body.expiration === undefined ? now + Number(body.params?.ttl ?? usual) * 1000 : Number(body.expiration)
    return Math.min(asked, now + CALENDAR_SECONDS * 1000)
}

/** Opens a channel on a resource and sends its `sync` notice. */
export const watch = (
    request: SimulationRequest,
    context: SimulationContext<GoogleState>,
    resource: string,
): SimulationResponse => {
    const body = jsonBody(request, googleWatchSchema)
    if (!body) return googleError(400, "invalid", "Invalid Value: id, type web_hook and address are required.")
    const now = context.now().getTime()
    const open = context.state.channels.filter((channel) => Date.parse(channel.expiresAt) > now)
    if (open.some((channel) => channel.id === body.id))
        return googleError(400, "channelIdNotUnique", `Channel id ${body.id} not unique`)
    const end = endOf(body, resource, now)
    // guess: what Google says to a channel that would be over at once is not published
    if (end <= now) return googleError(400, "invalid", "Invalid Value: the channel would already have expired.")
    const channel: GoogleChannel = {
        id: body.id,
        resourceId: sha256Url(resource).slice(0, RESOURCE_LENGTH),
        resource,
        address: body.address,
        token: body.token ?? null,
        expiresAt: new Date(end).toISOString(),
        messageNumber: 0,
    }
    context.state.channels = [...open, channel]
    notice(context, channel, "sync")
    return googleOk({
        kind: "api#channel",
        id: channel.id,
        resourceId: channel.resourceId,
        resourceUri: resourceUri(resource),
        ...(channel.token === null ? {} : { token: channel.token }),
        expiration: String(Date.parse(channel.expiresAt)),
    })
}

/** Closes a channel; both its id and its resource id must match. */
export const stopChannel = (
    request: SimulationRequest,
    context: SimulationContext<GoogleState>,
): SimulationResponse => {
    const body = jsonBody(request, googleStopSchema)
    if (!body) return googleError(400, "invalid", "Invalid Value: id and resourceId are required.")
    const found = context.state.channels.find(
        (channel) => channel.id === body.id && channel.resourceId === body.resourceId,
    )
    if (!found) return googleNotFound()
    context.state.channels = context.state.channels.filter((channel) => channel !== found)
    return googleEmpty()
}
