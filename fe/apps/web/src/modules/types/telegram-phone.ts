/** How one piece of a text of Telegram is marked; what the phone has no look for is plain. */
export type TelegramMark = "bold" | "italic" | "underline" | "strike" | "code" | "spoiler" | "cite"

/** One piece of a text of Telegram: its marks, and what a press on it does. */
export interface TelegramPiece {
    /** Where it begins in the text. */
    readonly at: number
    readonly text: string
    readonly marks: ReadonlyArray<TelegramMark>
    /** The page it opens, or null. */
    readonly href: string | null
    /** A command: a press sends it. */
    readonly isCommand: boolean
}

/** One button under a message of the bot. */
export interface TelegramKey {
    readonly id: string
    readonly text: string
    /** What a press does: tells the app, opens a page, copies a text, or nothing that api-sim has. */
    readonly kind: "callback" | "url" | "copy" | "other"
    /** The text a copy button copies; for the others what the app or the page is told. */
    readonly value: string
    /** The page it opens, or null. */
    readonly href: string | null
    readonly style: "danger" | "success" | "primary" | null
    /** It was pressed and the app has not answered yet. */
    readonly isWaiting: boolean
}

/** A picture inside a message. */
export interface TelegramPicture {
    readonly url: string
    readonly width: number
    readonly height: number
}

/** A file inside a message. */
export interface TelegramAttachment {
    readonly url: string
    readonly name: string
    /** How large it is, as the reader's language writes it. */
    readonly size: string
}

/** The message another one answers, in one line. */
export interface TelegramQuote {
    readonly name: string
    readonly text: string
}

/** One message of the chat as the phone draws it. */
export interface TelegramBubbleView {
    readonly id: string
    readonly side: "account" | "person"
    readonly pieces: ReadonlyArray<TelegramPiece>
    readonly picture: TelegramPicture | null
    readonly file: TelegramAttachment | null
    readonly quote: TelegramQuote | null
    readonly rows: ReadonlyArray<ReadonlyArray<TelegramKey>>
    /** The time it was sent, written as the reader's language writes it. */
    readonly time: string
    /** The line of the day it begins; null while the day stays the same. */
    readonly day: string | null
    /** The simulator wrote it in the place of an app. */
    readonly isSample: boolean
    readonly isEdited: boolean
    /** The bot was told of it: a filter of the app or privacy mode may keep a message from it. */
    readonly isTaken: boolean
    /** It came while the phone was open, so it enters once. */
    readonly isNew: boolean
}

/** One button of a board: a press sends its text. */
export interface TelegramPlate {
    readonly id: string
    readonly text: string
}

/** The buttons a bot puts where the keyboard of the phone would stand. */
export interface TelegramBoard {
    readonly rows: ReadonlyArray<ReadonlyArray<TelegramPlate>>
    /** As tall as a keyboard; otherwise only as tall as its buttons. */
    readonly isTall: boolean
}

/** What the app answered a press with. */
export interface TelegramNotice {
    readonly id: string
    readonly text: string
    /** A box one closes; otherwise a line that goes by itself. */
    readonly isAlert: boolean
}

/** What the bot is doing right now. */
export type TelegramDoing = "typing" | "photo" | "file" | "other"

/** The words of a message for a screen reader and beside its time. */
export interface TelegramBubbleWords {
    readonly picture: string
    readonly keys: string
    readonly edited: string
    readonly taken: string
    readonly kept: string
}

/** A private chat with a bot. */
export interface TelegramTalk {
    /** The simulator does not answer: the page says so, and the phone stands aside. */
    readonly isDown: boolean
    /** Whether the person has begun the chat, not yet, or blocked the bot since. */
    readonly stage: "new" | "open" | "blocked"
    readonly messages: ReadonlyArray<TelegramBubbleView>
    readonly now: string
    /** What the bot is doing right now, or null. */
    readonly doing: TelegramDoing | null
    readonly board: TelegramBoard | null
    /** The message the bot wants an answer to, over the line one writes on. */
    readonly reply: TelegramQuote | null
    /** What the bot wrote into the empty line, or nothing. */
    readonly hint: string
    readonly notice: TelegramNotice | null
    /** A sample takes no press: there is no app behind it. */
    readonly isPressable: boolean
    /** Sends a line and says whether it was taken. */
    readonly say: (text: string) => Promise<boolean>
    readonly begin: () => void
    readonly press: (buttonId: string) => void
    readonly sendPicture: (picture: string) => void
    readonly closeNotice: () => void
}
