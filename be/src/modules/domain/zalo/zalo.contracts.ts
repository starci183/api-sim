/** The Official Account of the shop. */
export interface ZaloOfficialAccount {
    /** `oa_id` of the shop's account. */
    readonly id: string
    /** Name customers see. */
    readonly name: string
    /** Short text about the shop. */
    readonly description: string
}

/** What a message can hold. */
export type ZaloMessageKind = "text" | "image" | "sticker" | "file" | "location" | "template"

/** One message of a chat. */
export interface ZaloMessage {
    /** `message_id` in answers and webhooks. */
    readonly id: string
    /** `customer` wrote it, or the shop's `oa` sent it. */
    readonly from: "customer" | "oa"
    /** What the message holds, which decides the fields set. */
    readonly kind: ZaloMessageKind
    /** Words of the message; null when the kind has none. */
    readonly text: string | null
    /** A picture, sticker or file served by the vendor port, or by the control API for one out of a loaded file. */
    readonly url: string | null
    /** Name of an attached file; null for other kinds. */
    readonly fileName: string | null
    /** Coordinates of a `location` message, else null. */
    readonly location: ZaloLocation | null
    /** ISO 8601 UTC time it was sent. */
    readonly at: string
    /** ISO 8601 UTC time the customer saw it; null until then. */
    seenAt: string | null
    /** Webhook that reported it; null when none was queued. */
    readonly deliveryId: string | null
}

/** A place on the map. */
export interface ZaloLocation {
    /** Degrees north, decimal. */
    readonly latitude: number
    /** Degrees east, decimal. */
    readonly longitude: number
}

/** The chat of one customer with the Official Account. Messages stand oldest first. */
export interface ZaloConversation {
    /** Simulator profile playing the customer. */
    readonly profileId: string
    /** The customer's id for this Official Account. */
    readonly userId: string
    /** True while the customer follows the account. */
    following: boolean
    /** ISO 8601 UTC time the customer last wrote; null if never. */
    lastCustomerAt: string | null
    /** Every message of the chat, oldest first. */
    readonly messages: Array<ZaloMessage>
}

/** One approved template. `body` holds `<name>` where a parameter goes. */
export interface ZaloTemplate {
    /** `template_id` a send names. */
    readonly id: string
    /** Title of the template in the ZBS console. */
    readonly name: string
    /** Review state; only `ENABLE` may be sent. */
    readonly status: "ENABLE" | "PENDING_REVIEW" | "REJECT" | "DISABLE"
    /** Text with `<name>` placeholders. */
    readonly body: string
    /** Parameters a send must or may give. */
    readonly params: ReadonlyArray<ZaloTemplateParam>
}

/** One parameter of a template. */
export interface ZaloTemplateParam {
    /** Placeholder it fills in the body. */
    readonly name: string
    /** True when a send without it is refused. */
    readonly required: boolean
    /** Format the value must have. */
    readonly type: "STRING" | "NUMBER" | "DATE" | "CURRENCY"
    /** Longest value accepted, in characters. */
    readonly maxLength: number
}

/** One template message sent to a phone number. */
export interface ZaloTemplateMessage {
    /** `msg_id` the send answered. */
    readonly id: string
    /** Phone number the app sent to, as given. */
    readonly phone: string
    /** The profile with this phone number, or null: nobody at the simulator holds it. */
    readonly profileId: string | null
    /** Template that was used. */
    readonly templateId: string
    /** Values by parameter name. */
    readonly data: Readonly<Record<string, string>>
    /** The body with the data filled in. */
    readonly text: string
    /** The app's own `tracking_id`, repeated in the webhook. */
    readonly trackingId: string
    /** ISO 8601 UTC time it was sent. */
    readonly at: string
    /** ISO 8601 UTC time the phone got it; null until then. */
    deliveredAt: string | null
    /** Delivery webhook queued for it; null when none. */
    deliveryId: string | null
}

/** The permission page an app opened; the screen reads it by `?request=<id>`. */
export interface ZaloSignInRequest {
    /** Value of `?request=` on the permission screen. */
    readonly id: string
    /** The `app_id` the app sent. */
    readonly appId: string
    /** Address the browser returns to with the code or the refusal. */
    readonly redirectUri: string
    /** The app's `state`, handed back unchanged; null when not sent. */
    readonly state: string | null
    /** PKCE challenge the exchange must match; null without PKCE. */
    readonly codeChallenge: string | null
    /** ISO 8601 UTC time the screen was opened. */
    readonly at: string
}

/** A one-time code, good for ten minutes. */
export interface ZaloCode {
    /** Value the app exchanges for tokens. */
    readonly code: string
    /** PKCE challenge the verifier must match, or null. */
    readonly codeChallenge: string | null
    /** ISO 8601 UTC time after which it is refused. */
    readonly expiresAt: string
}

/** The one living token pair. A refresh replaces both at once; the old refresh token then fails. */
export interface ZaloTokenPair {
    /** The `access_token` header value of API calls. */
    readonly accessToken: string
    /** ISO 8601 UTC time the access token stops working. */
    readonly accessExpiresAt: string
    /** False once expired from the control screens. */
    accessValid: boolean
    /** Token that buys the next pair, once. */
    readonly renewalToken: string
    /** ISO 8601 UTC time the refresh token stops working. */
    readonly refreshExpiresAt: string
}

/** Everything the Zalo simulator holds. The newest template message stands first. */
export interface ZaloState {
    /** The shop's Official Account. */
    account: ZaloOfficialAccount
    /** Chats with customers. */
    readonly conversations: Array<ZaloConversation>
    /** Templates a send can name. */
    templates: ReadonlyArray<ZaloTemplate>
    /** Template messages sent, newest first. */
    readonly templateMessages: Array<ZaloTemplateMessage>
    /** Template messages left today. */
    remainingQuota: number
    /** Permission screens opened by apps. */
    signInRequests: Array<ZaloSignInRequest>
    /** One-time codes handed out after consent. */
    codes: Array<ZaloCode>
    /** The living pair; null before the first consent. */
    tokens: ZaloTokenPair | null
}

/** The setting keys. `signaturePrefix` puts `mac=` before the signature. */
export type ZaloSettingKey = "appId" | "appSecret" | "oaSecretKey" | "signaturePrefix"

/** `POST /_sim/zalo/messages`: the customer writes to the Official Account. Answers the message. */
export interface ZaloMessageInput {
    /** Simulator profile playing the customer. */
    readonly profileId: string
    /** `text` when absent; `template` is not allowed. */
    readonly kind?: ZaloMessageKind
    /** Words the customer types. */
    readonly text?: string
    /** With `image`: a JPEG or PNG of at most one megabyte as a `data:` URL; a sample picture when absent. */
    readonly picture?: string
}

/** `POST /_sim/zalo/follow`: the customer follows (true when absent) or unfollows the Official Account. */
export interface ZaloFollowInput {
    /** Simulator profile that follows or unfollows. */
    readonly profileId: string
    /** False unfollows; follows when absent. */
    readonly following?: boolean
}

/** `POST /_sim/zalo/template-delivered`: the phone of the customer received the template message. */
export interface ZaloTemplateDeliveredInput {
    /** `msg_id` of the template message the phone received. */
    readonly messageId: string
}

/** `POST /_sim/zalo/sign-in`: the answer on the permission page. Answers `{ redirectTo }`. */
export interface ZaloSignInInput {
    /** Permission screen being answered. */
    readonly requestId: string
    /** True when the person pressed allow. */
    readonly allow: boolean
}
