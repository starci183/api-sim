/** The TikTok account of one profile. */
export interface TiktokAccount {
    /** Simulator profile that holds the account; `shopProfileId` of the state for the shop's own. */
    readonly profileId: string
    /** The name on the account when it is the shop's; null for a person, who goes by the profile's name. */
    readonly name: string | null
    /** The id of the shop's logo; null when there is none, and for a person. */
    readonly avatar: string | null
    /** Whether TikTok marks the account as verified. */
    readonly verified: boolean
    /** The person's id for this app, as the API answers it. */
    readonly openId: string
    /** The person's id across the apps of one developer. */
    readonly unionId: string
    /** Handle without `@`. */
    readonly username: string
    /** Profile text shown by the display API. */
    readonly bio: string
    /** Follower count; sample data. */
    readonly followers: number
    /** Followed account count; sample data. */
    readonly following: number
}

/** Who may see a video, in the vendor's own words. */
export type TiktokPrivacy = "PUBLIC_TO_EVERYONE" | "MUTUAL_FOLLOW_FRIENDS" | "FOLLOWER_OF_CREATOR" | "SELF_ONLY"

/** One video on a profile. There is no real picture; the screen draws a plain cover from `coverColor`. */
export interface TiktokVideo {
    /** Video id the display API answers. */
    readonly id: string
    /** Simulator profile that posted it. */
    readonly profileId: string
    /** Caption of the video. */
    readonly title: string
    /** Audience the video was posted to. */
    readonly privacy: TiktokPrivacy
    /** CSS colour of the drawn cover. */
    readonly coverColor: string
    /** Length in seconds. */
    readonly durationSeconds: number
    /** ISO 8601 UTC time it was posted. */
    readonly at: string
    /** True when an app published it rather than the sample data. */
    readonly madeByApp: boolean
    /** View count; sample data. */
    readonly views: number
    /** Like count; sample data. */
    readonly likes: number
    /** Comment count; sample data. */
    readonly comments: number
    /** Share count; sample data. */
    readonly shares: number
}

/** Where a publish stands, in the vendor's own words. */
export type TiktokPublishStatus =
    "PROCESSING_UPLOAD" | "PROCESSING_DOWNLOAD" | "SEND_TO_USER_INBOX" | "PUBLISH_COMPLETE" | "FAILED"

/** One publish the app started. */
export interface TiktokPublish {
    /** `publish_id` the app polls with. */
    readonly id: string
    /** Simulator profile the content goes to. */
    readonly profileId: string
    /** Direct post, or a draft sent to the person's inbox. */
    readonly kind: "direct" | "inbox"
    /** Whether the app uploads the bytes or TikTok pulls an address. */
    readonly source: "FILE_UPLOAD" | "PULL_FROM_URL"
    /** Caption the app gave. */
    readonly title: string
    /** Audience the app chose. */
    readonly privacy: TiktokPrivacy
    /** ISO 8601 UTC time the publish was started. */
    readonly at: string
    /** Size in bytes the app declared. */
    readonly videoBytes: number
    /** Bytes received so far on the upload address. */
    uploadedBytes: number
    /** Stage the status endpoint answers. */
    status: TiktokPublishStatus
    /** Vendor reason code; null unless it failed. */
    failReason: string | null
    /** Video created once public; null until then. */
    videoId: string | null
    /** Last webhook queued for it; null when none. */
    deliveryId: string | null
}

/** The sign-in page an app opened; the screen reads it by `?request=<id>`. */
export interface TiktokSignInRequest {
    /** Value of `?request=` on the sign-in screen. */
    readonly id: string
    /** The `client_key` the app sent. */
    readonly clientKey: string
    /** Address the browser returns to with the code or the refusal. */
    readonly redirectUri: string
    /** The app's `state`, handed back unchanged; null when not sent. */
    readonly state: string | null
    /** Scopes the app asked for. */
    readonly scopes: ReadonlyArray<string>
    /** PKCE challenge the exchange must match; null without PKCE. */
    readonly codeChallenge: string | null
    /** ISO 8601 UTC time the screen was opened. */
    readonly at: string
}

/** A one-time code. */
export interface TiktokCode {
    /** Value the app exchanges for tokens. */
    readonly code: string
    /** Address the exchange must repeat. */
    readonly redirectUri: string
    /** Person who allowed the app. */
    readonly profileId: string
    /** Scopes the person granted. */
    readonly scopes: ReadonlyArray<string>
    /** PKCE challenge the verifier must match, or null. */
    readonly codeChallenge: string | null
    /** ISO 8601 UTC time after which it is refused. */
    readonly expiresAt: string
}

/** What a person allowed the app: an access token for two hours and a refresh token for 180 days. */
export interface TiktokGrant {
    /** Person who allowed the app. */
    readonly profileId: string
    /** Scopes the tokens carry. */
    readonly scopes: ReadonlyArray<string>
    /** ISO 8601 UTC time of the consent. */
    readonly at: string
    /** Bearer token of API calls. */
    accessToken: string
    /** ISO 8601 UTC time the access token stops working. */
    accessExpiresAt: string
    /** False once expired or revoked from the control screens. */
    accessValid: boolean
    /** Token that buys a new access token. */
    renewalToken: string
    /** ISO 8601 UTC time the refresh token stops working. */
    refreshExpiresAt: string
}

/** Everything the TikTok simulator holds. The newest video and publish stand first. */
export interface TiktokState {
    /** Who the shop's own account belongs to: a person at the built-in shop, the shop itself at any other. */
    shopProfileId: string
    /** TikTok accounts of the simulator profiles. */
    accounts: Array<TiktokAccount>
    /** Videos on those accounts. */
    readonly videos: Array<TiktokVideo>
    /** Publishes apps started. */
    readonly publishes: Array<TiktokPublish>
    /** Sign-in screens opened by apps. */
    signInRequests: Array<TiktokSignInRequest>
    /** One-time codes handed out after consent. */
    codes: Array<TiktokCode>
    /** Consents with their token pairs. */
    grants: Array<TiktokGrant>
}

/** The setting keys. `audited` false lets the app post private videos only; `autoFinish` finishes a publish by itself after some seconds. */
export type TiktokSettingKey = "clientKey" | "clientSecret" | "audited" | "autoFinish"

/** `POST /_sim/tiktok/sign-in`: the answer on the sign-in page. Answers `{ redirectTo }`. */
export interface TiktokSignInInput {
    /** Sign-in screen being answered. */
    readonly requestId: string
    /** True when the person pressed allow. */
    readonly allow: boolean
    /** Person signing in. */
    readonly profileId?: string
    /** Scopes the person left ticked. */
    readonly scopes?: ReadonlyArray<string>
}

/** `POST /_sim/tiktok/publish-finish`: completes a publish, or fails it when `failReason` is given. Answers the publish. */
export interface TiktokPublishFinishInput {
    /** `publish_id` of the publish to finish. */
    readonly publishId: string
    /** One of the vendor's reasons, as `file_format_check_failed`. */
    readonly failReason?: string
}

/** `POST /_sim/tiktok/revoke`: the person removes the app from their connected apps. */
export interface TiktokRevokeInput {
    /** Person whose consent is withdrawn. */
    readonly profileId: string
}
