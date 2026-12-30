import { numberFrom } from "@modules/platform/primitives"
import type { SimulationContext, SimulationDeliveryId } from "@modules/platform/simulation-vendor"
import type { TiktokPublish, TiktokState } from "./tiktok.contracts"
import { tiktokEvent } from "./tiktok-webhook.policy"

const AUTO_FINISH_MS = 5000
const SAMPLE_SHOP = "tiem-mau"
const VIDEO_ID_FIRST = 7_000_000_000_001_000
const VIDEO_ID_ROOM = 1000
// a pulled video is never fetched, so its size is made up
const PULLED_BYTES = 10_485_760

/** The id the videos of a shop count from: two shops never publish the same one. */
const videoIdsAfter = (shopId: string): number =>
    shopId === SAMPLE_SHOP
        ? VIDEO_ID_FIRST
        : VIDEO_ID_FIRST + Number(numberFrom(12, "tiktok-video", shopId)) * VIDEO_ID_ROOM

/** Whether TikTok is still receiving the video. */
export const isProcessing = (publish: TiktokPublish): boolean =>
    publish.status === "PROCESSING_UPLOAD" || publish.status === "PROCESSING_DOWNLOAD"

/** Whether the publish can still move on. */
export const isOpen = (publish: TiktokPublish): boolean =>
    isProcessing(publish) || publish.status === "SEND_TO_USER_INBOX"

/** The video has arrived: an upload goes to the inbox of the person, anything else becomes a video on the profile. */
export const completePublish = (
    context: SimulationContext<TiktokState>,
    publish: TiktokPublish,
): SimulationDeliveryId => {
    if (publish.source === "PULL_FROM_URL") publish.uploadedBytes = PULLED_BYTES
    if (publish.kind === "inbox" && isProcessing(publish)) {
        publish.status = "SEND_TO_USER_INBOX"
        return null
    }
    const videoId = String(context.nextNumber("video", videoIdsAfter(context.shop.id)))
    context.state.videos.unshift({
        id: videoId,
        profileId: publish.profileId,
        title: publish.title,
        privacy: publish.privacy,
        coverColor: "green",
        durationSeconds: 15,
        at: context.now().toISOString(),
        madeByApp: true,
        views: 0,
        likes: 0,
        comments: 0,
        shares: 0,
    })
    publish.videoId = videoId
    publish.status = "PUBLISH_COMPLETE"
    // guess: the docs put `share_id` in `content` and do not say how it relates to a publish
    publish.deliveryId = tiktokEvent(context, "video.publish.completed", publish.profileId, { share_id: publish.id })
    return publish.deliveryId
}

/** The publish fails with one of the vendor's reasons. */
export const failPublish = (
    context: SimulationContext<TiktokState>,
    publish: TiktokPublish,
    reason: string,
): SimulationDeliveryId => {
    publish.status = "FAILED"
    publish.failReason = reason
    publish.deliveryId = tiktokEvent(context, "video.upload.failed", publish.profileId, { share_id: publish.id })
    return publish.deliveryId
}

/** When `autoFinish` is on, moves the publish on a few simulated seconds after the video arrived. */
export const finishLater = (context: SimulationContext<TiktokState>, publishId: string): void => {
    if (context.settings.values.autoFinish !== "true") return
    context.after(AUTO_FINISH_MS, (later) => {
        const publish = later.state.publishes.find((candidate) => candidate.id === publishId)
        if (publish && isProcessing(publish)) completePublish(later, publish)
    })
}
