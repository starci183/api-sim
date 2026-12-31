/** What a message of a chat with an Official Account carries. */
export type ZaloMessageKind = "text" | "image" | "sticker" | "file" | "location" | "template" | "request"

/** A button under a message of the account. */
export interface ZaloTalkButton {
    readonly id: string
    readonly title: string
    /** Sends its words to the account, opens an address, or does something only a real phone does. */
    readonly kind: "ask" | "link" | "phone"
    /** The address a link opens, else null. */
    readonly href: string | null
}

/** One message of the chat, on the side of who wrote it; what it does not carry is null. */
export interface ZaloTalkMessage {
    readonly id: string
    readonly side: "account" | "person"
    readonly kind: ZaloMessageKind
    readonly text: string | null
    /** The address of a picture, a sticker or a file. */
    readonly url: string | null
    readonly fileName: string | null
    /** How large its picture stands in the chat, in pixels. */
    readonly width: number
    readonly height: number
    /** The heading of a card that asks for the person's details. */
    readonly title: string | null
    readonly buttons: ReadonlyArray<ZaloTalkButton>
    /** The person has sent what the card asks for. */
    readonly isAnswered: boolean
    /** It reaches from side to side and has no round picture beside it. */
    readonly isWide: boolean
    readonly time: string
    /** The line of the day it begins; null while the day stays the same. */
    readonly day: string | null
    /** The simulator wrote it in the place of an app. */
    readonly isSample: boolean
    /** It came while the reader looked, so it moves in once. */
    readonly isNew: boolean
}

/** The words a message is drawn with. */
export interface ZaloMessageWords {
    /** Under a message the simulator wrote in the place of an app. */
    readonly sample: string
    readonly react: string
    readonly picture: string
    readonly sticker: string
    readonly place: string
    /** The button of the card that asks for details, before and after they are sent. */
    readonly share: string
    readonly shared: string
}

/** What a person hands over on the card that asks for it; a field left empty is an empty string. */
export interface ZaloDetails {
    readonly name: string
    readonly phone: string
    readonly address: string
    readonly ward: string
    readonly city: string
    readonly birthday: string
    readonly gender: string
}

/** The words of the page the details are written on. */
export interface ZaloDetailsWords extends ZaloDetails {
    readonly title: string
    readonly close: string
    readonly send: string
}

/** One gender, and its word in the reader's language. */
export interface ZaloGender {
    readonly value: string
    readonly label: string
}

/** The page over the chat a person writes their details on. */
export interface ZaloDetailsPage {
    readonly account: string
    readonly words: ZaloDetailsWords
    readonly values: ZaloDetails
    readonly genders: ReadonlyArray<ZaloGender>
    /** Everything Zalo needs is written. */
    readonly isReady: boolean
}

/** What one press of the tray under the field sends. */
export interface ZaloTrayItem {
    readonly id: string
    readonly label: string
    /** The address of a sticker; without one a glyph and the label stand. */
    readonly picture?: string
}

/** What the tray under the field holds. */
export interface ZaloTrayView {
    readonly kind: "stickers" | "more"
    readonly label: string
    readonly items: ReadonlyArray<ZaloTrayItem>
}
