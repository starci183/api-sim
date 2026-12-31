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
    readonly isSample?: boolean | undefined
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

/** One message as a phone draws it. */
export interface PhoneChatMessage {
    readonly id: string
    readonly side: "page" | "person"
    readonly text: string | null
    /** The address of its picture, or null. */
    readonly picture: string | null
    /** The line of the day it begins; null while the day stays the same. */
    readonly day: string | null
    /** The simulator wrote it in the place of an app. */
    readonly isSample: boolean
    /** It arrived while the phone was on screen: it enters once. */
    readonly isNew: boolean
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
    /** Under a message the simulator wrote in the place of an app. */
    readonly sample: string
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
    /** The Page hid it, and the reader is told so. */
    readonly isHidden: boolean
    /** What the one who is played can do with it. */
    readonly canAnswer: boolean
    readonly canHide: boolean
    readonly text: string
    readonly when: string
    readonly isNew: boolean
}

/** One post as the Page shows it. */
export interface PhonePost {
    readonly id: string
    readonly text: string
    readonly picture: string | null
    readonly when: string
    readonly likes: number
    readonly isLiked: boolean
    readonly isNew: boolean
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
    /** The address of their picture; left out while letters stand for it. */
    readonly picture?: string | null
}
