import type { SimulationDelivery } from "./simulation"

/** The two chat apps of Meta. */
export type MetaChatApp = "messenger" | "instagram"

/** A picture or a file of a message or of a post. */
export interface MetaPhoneAttachment {
    readonly type: string
    readonly url: string
}

/** A button the Page offers under its message. */
export interface PhoneReply {
    readonly title: string
    readonly payload: string
}

/** One message of the state. */
export interface MetaPhoneMessage {
    readonly id: string
    readonly from: "customer" | "page"
    readonly text: string | null
    readonly attachments: ReadonlyArray<MetaPhoneAttachment>
    readonly at: string
    readonly deliveryId: string | null
    readonly quickReplies?: ReadonlyArray<PhoneReply> | undefined
}

/** One thread of the state. */
export interface MetaPhoneConversation {
    readonly id: string
    readonly platform: MetaChatApp
    readonly profileId: string
    readonly messages: ReadonlyArray<MetaPhoneMessage>
    readonly typingUntil?: string | null | undefined
    readonly seenByPageAt?: string | null | undefined
}

/** One comment of a post in the state. */
export interface MetaPhoneComment {
    readonly id: string
    readonly parentId: string | null
    readonly profileId: string | null
    readonly message: string
    readonly hidden: boolean
    readonly at: string
}

/** One post of the state. */
export interface MetaPhonePost {
    readonly id: string
    readonly platform: MetaChatApp
    readonly message: string
    readonly attachments: ReadonlyArray<MetaPhoneAttachment>
    readonly status: string
    readonly at: string
    readonly likes: number
    readonly likedBy?: ReadonlyArray<string> | undefined
    readonly comments: ReadonlyArray<MetaPhoneComment>
}

/** What the phones read of the state of Meta at one shop. */
export interface MetaPhoneState {
    readonly conversations: ReadonlyArray<MetaPhoneConversation>
    readonly posts: ReadonlyArray<MetaPhonePost>
}

/** The state of Meta at one shop and its webhooks. */
export interface MetaPhoneView {
    readonly state: MetaPhoneState | undefined
    readonly deliveries: ReadonlyArray<SimulationDelivery>
}

/** One message as a phone draws it. */
export interface PhoneChatMessage {
    readonly id: string
    readonly side: "page" | "person"
    readonly text: string | null
    /** The address of its picture, or null. */
    readonly picture: string | null
}

/** What the runs of messages of a chat are drawn from. */
export interface PhoneChatTalk {
    /** When the talk began, written as the reader's language writes it. */
    readonly startedAt: string
    readonly groups: ReadonlyArray<ReadonlyArray<PhoneChatMessage>>
    readonly initials: string
    readonly logo: string | null
    readonly words: PhoneChatTalkWords
}

/** The words the runs of messages need. */
export interface PhoneChatTalkWords {
    readonly photo: string
}

/** The picture that stands over a name, and how large it is. */
export interface PhoneFaceView {
    readonly initials: string
    readonly logo: string | null
    readonly size: number
}

/** One comment as the Page shows it to one person. */
export interface PhoneComment {
    readonly id: string
    readonly author: string
    readonly initial: string
    /** The Page wrote it. */
    readonly isPage: boolean
    readonly isReply: boolean
    readonly text: string
    readonly when: string
}

/** One post as the Page shows it. */
export interface PhonePost {
    readonly id: string
    readonly text: string
    readonly picture: string | null
    readonly when: string
    readonly likes: number
    readonly isLiked: boolean
    readonly comments: ReadonlyArray<PhoneComment>
}

/** A post with its counts written. */
export interface PhoneCountedPost extends PhonePost {
    readonly liked: string
    readonly counted: string
}

/** The person whose phone it is, as the field of a comment shows them. */
export interface PhonePerson {
    readonly initial: string
    readonly name: string
}

/** The note under a phone when a message did not reach the app. */
export interface PhoneDeliveryNoteView {
    readonly isShown: boolean
    readonly title: string
    readonly description: string
    readonly retry: string
    readonly isPending: boolean
}
