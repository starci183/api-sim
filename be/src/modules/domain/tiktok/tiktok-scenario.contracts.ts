import type { TiktokState } from "./tiktok.contracts"
import type { TiktokFinishBody, TiktokRevokeBody, TiktokSampleBody } from "./tiktok.schema"

/** The actions a story uses, each with its input. */
export interface TiktokScenarioActions {
    /** TikTok is done with a video, well or not. */
    readonly "publish-finish": TiktokFinishBody
    /** The owner of an account removes the app. */
    readonly revoke: TiktokRevokeBody
    /** The simulator publishes in the place of an app. */
    readonly "sample-publish": TiktokSampleBody
}

/** TikTok as a story may touch it. */
export interface TiktokPlace {
    /** The vendor id. */
    readonly id: "tiktok"
    /** The accounts with their videos and publishes. */
    readonly state: TiktokState
    /** What can be done. */
    readonly actions: TiktokScenarioActions
}
