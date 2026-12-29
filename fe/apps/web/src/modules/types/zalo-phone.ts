/** What a message of a chat with an Official Account carries. */
export type ZaloMessageKind = "text" | "image" | "sticker" | "file" | "location" | "template"

/** One message of the chat, on the side of who wrote it; what it does not carry is null. */
export interface ZaloTalkMessage {
    readonly id: string
    readonly side: "account" | "person"
    readonly kind: ZaloMessageKind
    readonly text: string | null
    /** The address of a picture, a sticker or a file. */
    readonly url: string | null
    readonly fileName: string | null
    /** The latitude and the longitude of a place, written as they are. */
    readonly place: string | null
    readonly time: string
    /** It came while the reader looked, so it moves in once. */
    readonly isNew: boolean
}

/** The words a message is drawn with. */
export interface ZaloMessageWords {
    readonly react: string
    readonly picture: string
    readonly sticker: string
    readonly place: string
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
