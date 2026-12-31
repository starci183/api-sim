/** The two products a conversation, a post or a comment can live in. */
export type MetaPlatform = "messenger" | "instagram"

/** A Page with its linked Instagram account. */
export interface MetaPage {
    /** Numeric Page id, as Graph paths name it. */
    readonly id: string
    /** Name people see on the Page. */
    name: string
    /** Business category shown with the Page. */
    category: string
    /** Id of the linked Instagram account. */
    readonly instagramId: string
    /** Handle of the linked account, without `@`. */
    instagramUsername: string
    /** Follower count of the Page; sample data. */
    followers: number
    /** The webhook fields the app subscribed this Page to. */
    subscribedFields: Array<string>
}

/** A file in a message or a post; `url` is served by the vendor port. */
export interface MetaAttachment {
    /** How the file is sent and shown. */
    readonly type: "image" | "video" | "audio" | "file"
    /** Absolute address on the vendor port, or the control API's own for a picture out of a loaded file. */
    readonly url: string
}

/** One button the Page puts under a message; a tap sends its words with its payload. */
export interface MetaQuickReply {
    /** Words on the button and of the message a tap sends; Meta cuts them at 20 characters. */
    readonly title: string
    /** What the webhook of the tap carries. */
    readonly payload: string
}

/** One message of a conversation. */
export interface MetaMessage {
    /** Message id, the `mid` of webhooks and answers. */
    readonly id: string
    /** `customer` for what a person wrote, `page` for what the shop or app sent. */
    readonly from: "customer" | "page"
    /** Words of the message; null for a message of files only. */
    readonly text: string | null
    /** Files sent with the message, empty for plain text. */
    readonly attachments: ReadonlyArray<MetaAttachment>
    /** ISO 8601 UTC time it was sent. */
    readonly at: string
    /** ISO 8601 UTC time of delivery; null until delivered. */
    deliveredAt: string | null
    /** ISO 8601 UTC time it was read; null until read. */
    readAt: string | null
    /** The comment this private reply answers, or null. */
    readonly commentId: string | null
    /** Id of the webhook that reported it; null when none was queued. */
    readonly deliveryId: string | null
    /** The buttons a Page message offers. */
    readonly quickReplies?: ReadonlyArray<MetaQuickReply>
    /** The payload of the button a customer tapped to send this message. */
    readonly quickReplyPayload?: string
    /** True for what the simulator wrote in the place of an app; the phone says so under it. */
    readonly isSample?: boolean
}

/** One customer talking to one Page on one platform. Messages stand oldest first. */
export interface MetaConversation {
    /** Thread id, what the screens and `/_sim/meta/read` name it by. */
    readonly id: string
    /** Whether it is a Messenger or an Instagram chat. */
    readonly platform: MetaPlatform
    /** Page the customer writes to. */
    readonly pageId: string
    /** Simulator profile playing the customer. */
    readonly profileId: string
    /** The customer's id for this Page. */
    readonly scopedId: string
    /** The last message of the customer; the Page may answer for 24 hours after it. */
    lastCustomerAt: string | null
    /** True while the customer blocks the Page, so sends are refused. */
    blocked: boolean
    /** Every message of the thread, oldest first. */
    readonly messages: Array<MetaMessage>
    /** Until when the Page shows as typing (`sender_action`); it goes off by itself after twenty seconds. */
    typingUntil?: string | null
    /** When the Page last read what the customer wrote: `mark_seen`, or an answer. */
    seenByPageAt?: string | null
}

/** One comment; the Page wrote it when `profileId` is null. */
export interface MetaComment {
    /** Comment id, as Graph paths name it. */
    readonly id: string
    /** Comment this one replies to; null for a top-level comment. */
    readonly parentId: string | null
    /** Simulator profile that wrote it; null for the Page. */
    readonly profileId: string | null
    /** Current text, changed by an edit. */
    message: string
    /** True while hidden from the public. */
    hidden: boolean
    /** ISO 8601 UTC time it was written. */
    readonly at: string
    /** ISO 8601 UTC time of the last edit; null when never edited. */
    editedAt: string | null
}

/** One post of the Page, or one Instagram media. Comments stand oldest first. */
export interface MetaPost {
    /** Post or media id, as Graph paths name it. */
    readonly id: string
    /** Whether it is a Page post or an Instagram media. */
    readonly platform: MetaPlatform
    /** Page that published it. */
    readonly pageId: string
    /** Text or caption of the post. */
    message: string
    /** Pictures and videos shown with the post. */
    readonly attachments: ReadonlyArray<MetaAttachment>
    /** Where it stands: visible, waiting for its time, or held back. */
    status: "published" | "scheduled" | "unpublished"
    /** ISO 8601 UTC time it should go out; null when not scheduled. */
    readonly scheduledFor: string | null
    /** ISO 8601 UTC time it was made. */
    readonly at: string
    /** Whether the app made it through the API. */
    readonly madeByApp: boolean
    /** Number of likes; sample data plus the likes of the played people. */
    likes: number
    /** The played people who like it. */
    likedBy?: Array<string>
    /** Comments and replies, oldest first. */
    readonly comments: Array<MetaComment>
}

/** An Instagram media container waiting to be published. */
export interface MetaContainer {
    /** Creation id that `media_publish` takes. */
    readonly id: string
    /** Page whose Instagram account made it. */
    readonly pageId: string
    /** Text the media gets when published. */
    readonly caption: string
    /** The picture or video the app named by address. */
    readonly attachments: ReadonlyArray<MetaAttachment>
    /** Publishing stage that `status_code` answers. */
    status: "IN_PROGRESS" | "FINISHED" | "PUBLISHED" | "ERROR"
}

/** An uploaded photo that is not shown yet, for a post with several photos. */
export interface MetaUpload {
    /** Photo id that a later post attaches by. */
    readonly id: string
    /** Page the photo was uploaded to. */
    readonly pageId: string
    /** The stored picture. */
    readonly attachment: MetaAttachment
}

/** A person's answer to a lead form of an ad. */
export interface MetaLead {
    /** `leadgen_id` of the answer. */
    readonly id: string
    /** Lead form that was filled in. */
    readonly formId: string
    /** Simulator profile that filled it in. */
    readonly profileId: string
    /** ISO 8601 UTC time it was sent in. */
    readonly at: string
    /** Answers by form field name. */
    readonly fields: Readonly<Record<string, string>>
}

/** A lead form of a Page. */
export interface MetaLeadForm {
    /** Form id, as Graph paths name it. */
    readonly id: string
    /** Page the form belongs to. */
    readonly pageId: string
    /** Title of the form. */
    readonly name: string
}

/** The sign-in page an app opened; the screen reads it by `?request=<id>`. */
export interface MetaSignInRequest {
    /** Value of `?request=` on the sign-in screen. */
    readonly id: string
    /** The `client_id` the app sent. */
    readonly clientId: string
    /** Address the browser returns to with the code or the refusal. */
    readonly redirectUri: string
    /** The app's `state`, handed back unchanged; null when not sent. */
    readonly state: string | null
    /** Permissions the app asked for. */
    readonly scopes: ReadonlyArray<string>
    /** ISO 8601 UTC time the screen was opened. */
    readonly at: string
}

/** A one-time code, good for ten minutes. */
export interface MetaCode {
    /** Value the app exchanges for a token. */
    readonly code: string
    /** Address the exchange must repeat. */
    readonly redirectUri: string
    /** Person who allowed the app. */
    readonly profileId: string
    /** Pages the person picked. */
    readonly pageIds: ReadonlyArray<string>
    /** Permissions the person granted. */
    readonly scopes: ReadonlyArray<string>
    /** ISO 8601 UTC time after which it is refused. */
    readonly expiresAt: string
}

/** A token of a person or of a Page. `expiresAt` null never expires. */
export interface MetaToken {
    /** The access token string a call presents. */
    readonly token: string
    /** Token of a person or of a Page. */
    readonly kind: "user" | "page"
    /** Person it acts for; null when the token stands for no profile. */
    readonly profileId: string | null
    /** Pages it may act on. */
    readonly pageIds: ReadonlyArray<string>
    /** Permissions it carries. */
    readonly scopes: ReadonlyArray<string>
    /** ISO 8601 UTC expiry; null never expires. */
    readonly expiresAt: string | null
    /** False once expired or revoked from the control screens. */
    valid: boolean
}

/** One picture the vendor port serves under `/_media`. */
export interface MetaMedia {
    /** The file name in the address. */
    readonly name: string
    /** The mime type. */
    readonly type: string
    /** The bytes in base64. */
    readonly content: string
}

/** Everything the Facebook and Instagram simulator holds. The newest post stands first. */
export interface MetaState {
    /** The shop's Pages with their subscriptions. */
    readonly pages: Array<MetaPage>
    /** Messenger and Instagram threads. */
    readonly conversations: Array<MetaConversation>
    /** Page posts and Instagram media. */
    readonly posts: Array<MetaPost>
    /** Instagram containers created and not yet forgotten. */
    containers: Array<MetaContainer>
    /** Unpublished photos waiting to be attached. */
    uploads: Array<MetaUpload>
    /** The newest pictures people sent, oldest first. */
    media: Array<MetaMedia>
    /** Lead forms of the Pages. */
    readonly leadForms: Array<MetaLeadForm>
    /** Answers people gave to the forms. */
    readonly leads: Array<MetaLead>
    /** Sign-in screens opened by apps. */
    signInRequests: Array<MetaSignInRequest>
    /** One-time codes handed out after consent. */
    codes: Array<MetaCode>
    /** User and Page tokens issued. */
    tokens: Array<MetaToken>
    /** Whether the app answered the last `hub.challenge` rightly; null before the first check. */
    webhookVerified: boolean | null
}

/** The setting keys. `pageToken` is a ready Page token, so an app can start without the sign-in. */
export type MetaSettingKey = "appId" | "appSecret" | "verifyToken" | "pageToken" | "instagramCommentId" // id | comment_id

/** `POST /_sim/meta/messages`: the customer writes to a Page. Answers the message. */
export interface MetaMessageInput {
    /** Simulator profile playing the customer. */
    readonly profileId: string
    /** Chat product to write in; Messenger when absent. */
    readonly platform?: MetaPlatform
    /** Page written to; the first Page when absent. */
    readonly pageId?: string
    /** Words the customer types. */
    readonly text?: string
    /** Sends a picture: `picture`, or a sample one. */
    readonly image?: boolean
    /** With `image`: a JPEG or PNG of at most one megabyte as a `data:` URL. */
    readonly picture?: string
    /** The payload of the quick reply the customer tapped; `text` is its words. */
    readonly quickReply?: string
}

/** `POST /_sim/meta/read` and `/_sim/meta/block`: the customer reads the Page's messages, or blocks and unblocks it. */
export interface MetaConversationInput {
    /** Thread the read or block applies to. */
    readonly conversationId: string
    /** Only for `block`; true when absent. */
    readonly blocked?: boolean
}

/** `POST /_sim/meta/comments`: the customer comments, or answers a comment. Answers the comment. */
export interface MetaCommentInput {
    /** Simulator profile that comments. */
    readonly profileId: string
    /** Post or media commented on. */
    readonly postId: string
    /** Text of the comment. */
    readonly message: string
    /** Comment being answered; absent comments the post itself. */
    readonly parentId?: string
}

/** `POST /_sim/meta/sample-answer`: the simulator answers in the place of an app that is not there. */
export interface MetaSampleInput {
    /** The customer who is answered. */
    readonly profileId: string
    /** Chat product to write in; Messenger when absent. */
    readonly platform?: MetaPlatform | undefined
    /** Comment answered in public, in place of a message. */
    readonly commentId?: string | undefined
    /** The words. */
    readonly text: string
}

/** `POST /_sim/meta/comments-edit` (with `message`) and `/_sim/meta/comments-delete`. */
export interface MetaCommentChangeInput {
    /** Comment to edit or delete. */
    readonly commentId: string
    /** New text, used by the edit only. */
    readonly message?: string
}

/** `POST /_sim/meta/comments-reply`: the owner of the Page answers a comment by hand, not through the app. */
export interface MetaCommentReplyInput {
    /** Comment being answered. */
    readonly commentId: string
    /** Text of the reply. */
    readonly message: string
}

/** `POST /_sim/meta/comments-hide`: the owner of the Page hides a comment of somebody else, or shows it again. */
export interface MetaCommentHideInput {
    /** Comment to hide or show. */
    readonly commentId: string
    /** False shows it again; hides when absent. */
    readonly hidden?: boolean
}

/** `POST /_sim/meta/posts`: a post made on the Page itself, not by the app. */
export interface MetaPostInput {
    /** Text of the post. */
    readonly message: string
    /** Page post or Instagram media; Messenger means the Page. */
    readonly platform?: MetaPlatform
    /** Page that posts; the first Page when absent. */
    readonly pageId?: string
    /** True attaches a sample picture. */
    readonly image?: boolean
    /** With `image`: a JPEG or PNG of at most one megabyte as a `data:` URL. */
    readonly picture?: string
}

/** The played person behind a like. */
export interface MetaLiker {
    /** Profile id. */
    readonly id: string
    /** Display name of the profile. */
    readonly name: string
}

/** `POST /_sim/meta/likes`: a person likes a post of the Page, or takes the like back. */
export interface MetaLikeInput {
    /** Simulator profile that likes. */
    readonly profileId: string
    /** Post or media liked. */
    readonly postId: string
}

/** `POST /_sim/meta/leads`: a person fills in a lead form. */
export interface MetaLeadInput {
    /** Simulator profile that fills in the form. */
    readonly profileId: string
    /** Form to fill in; the first form when absent. */
    readonly formId?: string
}

/** `POST /_sim/meta/sign-in`: the answer on the sign-in page. Answers `{ redirectTo }`. `POST /_sim/meta/verify` takes no input. */
export interface MetaSignInInput {
    /** Sign-in screen being answered. */
    readonly requestId: string
    /** True when the person pressed allow. */
    readonly allow: boolean
    /** Person signing in. */
    readonly profileId?: string
    /** Pages the person picked. */
    readonly pageIds?: ReadonlyArray<string>
    /** Permissions the person left ticked. */
    readonly scopes?: ReadonlyArray<string>
}
