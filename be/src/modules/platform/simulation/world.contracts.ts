import type { ShopChatPlace, ShopPlace, ShopPost } from "@modules/platform/simulation-vendor"

/** The pictures of a world file by the name the file gives them, each a PNG, JPEG or WebP picture as a `data:` URL. */
export interface WorldFilePictures {
    readonly [name: string]: string
}

/** Settings of a vendor by the key of the field. */
export interface WorldFileValues {
    readonly [key: string]: string
}

/** One person of a world file. */
export interface WorldFilePerson {
    /** The id the shops name the person by. */
    readonly id: string
    /** An invented name. */
    readonly name: string
    /** Only the part before `@` is kept. */
    readonly email?: string | undefined
    /** An invented Vietnamese number. */
    readonly phone?: string | undefined
    /** The colour of the avatar. */
    readonly color?: string | undefined
}

/** What a customer sees of a shop; the shop gives it for every place at once, a place for itself. */
export interface WorldFileProfile {
    /** The name. */
    readonly name?: string | undefined
    /** The kind of business. */
    readonly kind?: string | undefined
    /** One or two sentences. */
    readonly description?: string | undefined
    /** What a customer reads on opening the chat. */
    readonly greeting?: string | undefined
    /** An invented Vietnamese number, or empty. */
    readonly phone?: string | undefined
    /** The street address in one line. */
    readonly address?: string | undefined
    /** How many people follow it. */
    readonly followers?: number | undefined
    /** Whether it carries the vendor's mark of a verified account. */
    readonly verified?: boolean | undefined
    /** The name of a picture of the file. */
    readonly logo?: string | undefined
    /** The name of a picture of the file. */
    readonly cover?: string | undefined
}

/** What one place shows; a missing field is the shop's. */
export interface WorldFilePlace extends WorldFileProfile {
    /** The name in links there, without the `@`. */
    readonly handle?: string | undefined
}

/** The account of the shop at a vendor that declares the form of one; a missing field is the shop's. */
export interface WorldFileVendorPlace extends WorldFileProfile {
    /** What the vendor calls the account, by key; a missing one is made from the shop's id. */
    readonly fields?: WorldFileValues | undefined
}

/** The same by the id of the vendor. */
export interface WorldFileVendorPlaces {
    readonly [vendor: string]: WorldFileVendorPlace
}

/** One answer to a comment. */
export interface WorldFileReply {
    /** The id of a person, or `shop`. */
    readonly from: string
    /** The words. */
    readonly text: string
    /** A moment with its zone, or a time before now such as `-2d3h`. */
    readonly at: string
}

/** One comment under a post. */
export interface WorldFileComment extends WorldFileReply {
    /** The answers to it. */
    readonly replies?: ReadonlyArray<WorldFileReply> | undefined
}

/** One old post. */
export interface WorldFilePost {
    /** Where it stands. */
    readonly on: ShopPost["on"]
    /** The words; a picture alone has none. */
    readonly text: string
    /** The name of a picture of the file. */
    readonly picture?: string | undefined
    /** How many people liked it. */
    readonly likes?: number | undefined
    /** A moment with its zone, or a time before now. */
    readonly at: string
    /** The comments. */
    readonly comments?: ReadonlyArray<WorldFileComment> | undefined
}

/** One message of a conversation. */
export interface WorldFileMessage {
    /** Who wrote it. */
    readonly from: "customer" | "shop"
    /** The words. */
    readonly text?: string | undefined
    /** The name of a picture of the file. */
    readonly picture?: string | undefined
    /** A moment with its zone, or a time before now. */
    readonly at: string
}

/** One conversation with one person. */
export interface WorldFileConversation {
    /** Where they talk. */
    readonly on: ShopChatPlace
    /** The id of the person. */
    readonly person: string
    /** The messages. */
    readonly messages: ReadonlyArray<WorldFileMessage>
}

/** What the shop answered to a review. */
export interface WorldFileReviewReply {
    /** The words. */
    readonly text: string
    /** A moment with its zone, or a time before now. */
    readonly at: string
}

/** One old Google review. Without `person` and `name` the customer hides who they are. */
export interface WorldFileReview {
    /** The id of a person, who has at most one. */
    readonly person?: string | undefined
    /** The invented name of a customer nobody can play. */
    readonly name?: string | undefined
    /** 1 to 5. */
    readonly stars: number
    /** The words; stars only when absent. */
    readonly text?: string | undefined
    /** A moment with its zone, or a time before now. */
    readonly at: string
    /** The answer of the shop. */
    readonly reply?: WorldFileReviewReply | undefined
}

/** One bank account. */
export interface WorldFileBankAccount {
    /** What the transfers name it by; its number when absent. */
    readonly id?: string | undefined
    /** The short name of the bank. */
    readonly bank: string
    /** 6 to 19 digits, at one shop only. */
    readonly number: string
    /** The name it is registered under; made from the shop's name when absent. */
    readonly holder?: string | undefined
    /** Whole VND before the first transfer. */
    readonly balance?: number | undefined
    /** Accounts with the same word share one connection; the first account has the shop's first, any other its own. */
    readonly connection?: string | undefined
}

/** One old transfer. */
export interface WorldFileTransaction {
    /** The id or number of a bank account; the first when absent. */
    readonly account?: string | undefined
    /** Whole VND, above zero. */
    readonly amount: number
    /** Money the shop got, unless it says `out`. */
    readonly direction?: "in" | "out" | undefined
    /** The transfer text. */
    readonly content: string
    /** A moment with its zone, or a time before now. */
    readonly at: string
}

/** The webhook address and keys of one connection; a file with them is private. */
export interface WorldFileKeys {
    /** The vendor id. */
    readonly vendor: string
    /** The bank account that leads to the connection, where a vendor has several for one shop. */
    readonly account?: string | undefined
    /** Where its webhooks go. */
    readonly webhookUrl?: string | undefined
    /** The settings. */
    readonly values?: WorldFileValues | undefined
}

/** One shop with what happened at it. */
export interface WorldFileShop extends WorldFileProfile, Partial<Record<ShopPlace, WorldFilePlace | undefined>> {
    /** The key: a shop with the same id keeps its keys when the file is loaded again. */
    readonly id: string
    /** What the simulator calls it, and its name at every place that has none of its own. */
    readonly name: string
    /** Its accounts at the other vendors, by vendor id. */
    readonly places?: WorldFileVendorPlaces | undefined
    /** Where it is paid; one made-up account when absent. */
    readonly bankAccounts?: ReadonlyArray<WorldFileBankAccount> | undefined
    /** The posts. */
    readonly posts?: ReadonlyArray<WorldFilePost> | undefined
    /** The conversations, one for each person and place. */
    readonly conversations?: ReadonlyArray<WorldFileConversation> | undefined
    /** The Google reviews. */
    readonly reviews?: ReadonlyArray<WorldFileReview> | undefined
    /** The transfers. */
    readonly transactions?: ReadonlyArray<WorldFileTransaction> | undefined
    /** Addresses and keys. */
    readonly keys?: ReadonlyArray<WorldFileKeys> | undefined
}

/** A whole world in one file: people, shops and what happened between them. */
export interface WorldFile {
    /** The version of the form. */
    readonly apiSimWorld: 1
    /** What the file calls itself. */
    readonly name?: string | undefined
    /** The people every shop meets. */
    readonly people: ReadonlyArray<WorldFilePerson>
    /** The pictures, each once. */
    readonly pictures?: WorldFilePictures | undefined
    /** The shops; the first is the one meant wherever none is named. */
    readonly shops: ReadonlyArray<WorldFileShop>
}
