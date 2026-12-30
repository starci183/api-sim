import type { SimulationActionResult, SimulationContext } from "@modules/platform/simulation-vendor"
import { TiktokError, TiktokErrorCode } from "./errors/tiktok.error"
import { openAccountOf } from "./tiktok-account.policy"
import type { TiktokPublish, TiktokState } from "./tiktok.contracts"
import { tiktokSampleSchema } from "./tiktok.schema"

const PUBLISH_ID_HEX = 24

const refused = (message: string, code: TiktokErrorCode = TiktokErrorCode.InputInvalid): TiktokError =>
    new TiktokError({ code, params: { message } })

/**
 * The simulator sends a video in the place of an app that is not there. It is refused once a person connected an app: a
 * sample must never pass for the app's own post.
 */
export const tiktokSamplePublish = (
    input: unknown,
    context: SimulationContext<TiktokState>,
): SimulationActionResult => {
    const parsed = tiktokSampleSchema.safeParse(input)
    if (!parsed.success) throw refused('Send {"profileId": text, "title": text}.')
    const { profileId, title } = parsed.data
    if (context.state.grants.length > 0 || context.settings.webhookUrl !== "")
        throw refused("An app is connected here; it publishes by itself.", TiktokErrorCode.AppConnected)
    if (!context.profiles.some(({ id }) => id === profileId))
        throw refused("Choose a profile.", TiktokErrorCode.ProfileNotChosen)
    openAccountOf(context, profileId)
    const publish: TiktokPublish = {
        id: `v_pub_url~v2.${context.randomHex(PUBLISH_ID_HEX)}`,
        profileId,
        kind: "direct",
        source: "PULL_FROM_URL",
        title,
        privacy: "PUBLIC_TO_EVERYONE",
        at: context.now().toISOString(),
        videoBytes: 0,
        uploadedBytes: 0,
        status: "PROCESSING_DOWNLOAD",
        failReason: null,
        videoId: null,
        deliveryId: null,
    }
    context.state.publishes.unshift(publish)
    return { deliveryIds: [], result: publish }
}
