/** The places a customer meets a shop, each with a profile of its own. */
export type ShopPlace = "facebook" | "zalo" | "tiktok" | "google" | "telegram"

/** What a customer sees of a shop at one place. */
export interface ShopProfile {
    /** 1 to 60 characters. */
    readonly name: string
    /** The id of the kept logo, or null for none. */
    readonly logo: string | null
    /** The id of the kept cover picture, or null for none. */
    readonly cover: string | null
    /** The kind of business in the person's own words; empty when not said. */
    readonly kind: string
    /** One or two sentences about the shop; empty when not said. */
    readonly description: string
    /** What a customer reads on opening the chat; empty when not said. */
    readonly greeting: string
    /** An invented Vietnamese number, `84` first and digits only; empty for none. */
    readonly phone: string
    /** The street address in one line; empty for none. */
    readonly address: string
    /** How many people follow it. */
    readonly followers: number
    /** Whether it carries the vendor's mark of a verified account. */
    readonly verified: boolean
}

/** One bank account a shop is paid on. */
export interface ShopBankAccount {
    /** The key of the account within its shop. */
    readonly id: string
    /** The short name of the bank. */
    readonly bank: string
    /** The account number, digits only. */
    readonly number: string
    /** The name the account is registered under. */
    readonly holder: string
    /** Accounts of a shop with the same word share one connection at the payment vendor; empty is the shop's first. */
    readonly connection: string
    /** Whole VND before the first transfer the simulator knows. */
    readonly balance: number
}

/** The profile of a shop at one place, set up there by itself. */
export interface ShopAccount extends ShopProfile {
    /** The Instagram, TikTok or Telegram bot name in links, without `@`; empty at a place that has none. */
    readonly handle: string
}

/** One invented shop: what each place shows of it, and where it is paid. No place takes a value from another. */
export interface SimulationShop {
    /** Its key, which the vendors' ids are made from. */
    readonly id: string
    /** What the simulator calls it in its own lists; no customer sees it. */
    readonly name: string
    /** The profile at each place. */
    readonly accounts: Readonly<Record<ShopPlace, ShopAccount>>
    /** Where it is paid, at least one. */
    readonly bankAccounts: ReadonlyArray<ShopBankAccount>
}

/** One comment under an old post, or an answer to one. */
export interface ShopComment {
    /** The id of the person who wrote it, or null for the shop. */
    readonly personId: string | null
    /** The words. */
    readonly text: string
    /** The simulated ISO instant. */
    readonly at: string
    /** The answers to it, oldest first; an answer has none. */
    readonly replies: ReadonlyArray<ShopComment>
}

/** One post the shop already had. */
export interface ShopPost {
    /** Where it stands. */
    readonly on: "facebook" | "instagram"
    /** The words; empty for a picture alone. */
    readonly text: string
    /** Its picture or null: an id in a file, an address below `/_sim/pictures/` at a vendor, which may tell a `data:` URL. */
    readonly picture: string | null
    /** How many people liked it. */
    readonly likes: number
    /** The simulated ISO instant. */
    readonly at: string
    /** The comments, oldest first. */
    readonly comments: ReadonlyArray<ShopComment>
}

/** One message of an old conversation. */
export interface ShopMessage {
    /** Who wrote it. */
    readonly from: "customer" | "shop"
    /** The words; empty for a picture alone. */
    readonly text: string
    /** Its picture or null: an id in a file, an address below `/_sim/pictures/` at a vendor, which may tell a `data:` URL. */
    readonly picture: string | null
    /** The simulated ISO instant. */
    readonly at: string
}

/** Where a conversation can be. */
export type ShopChatPlace = "zalo" | "facebook" | "instagram" | "telegram"

/** One old conversation with one person. */
export interface ShopConversation {
    /** Where they talk. */
    readonly on: ShopChatPlace
    /** The person. */
    readonly personId: string
    /** The messages, oldest first. */
    readonly messages: ReadonlyArray<ShopMessage>
}

/** One old transfer. */
export interface ShopTransaction {
    /** The `id` of the bank account. */
    readonly accountId: string
    /** Whole VND, above zero. */
    readonly amount: number
    /** Money the shop got, or paid. */
    readonly direction: "in" | "out"
    /** The transfer text. */
    readonly content: string
    /** The simulated ISO instant. */
    readonly at: string
}

/** What the shop answered to a review. */
export interface ShopReviewReply {
    /** The words. */
    readonly text: string
    /** The simulated ISO instant. */
    readonly at: string
}

/** One old review of the shop. */
export interface ShopReview {
    /** The id of the person who left it, or null for a customer nobody can play. */
    readonly personId: string | null
    /** The name shown with it; empty for a customer who hides it. */
    readonly name: string
    /** 1 to 5. */
    readonly stars: number
    /** The words; empty for stars only. */
    readonly text: string
    /** The simulated ISO instant. */
    readonly at: string
    /** The answer of the shop, or null. */
    readonly reply: ShopReviewReply | null
}

/** What happened at a shop before the simulator opened it; every list is oldest first. */
export interface ShopContent {
    /** The posts. */
    readonly posts: ReadonlyArray<ShopPost>
    /** The conversations. */
    readonly conversations: ReadonlyArray<ShopConversation>
    /** The transfers. */
    readonly transactions: ReadonlyArray<ShopTransaction>
    /** The reviews, at most one of each person; absent when the file tells of none. */
    readonly reviews?: ReadonlyArray<ShopReview>
}

/** What a vendor tells of a shop for a download; a list it does not hold is absent. */
export interface ShopReport extends Partial<ShopContent> {
    /** Whole VND on each bank account now, by its id. */
    readonly balances?: Readonly<Record<string, number>>
}

/** What a vendor opens a connection with. */
export interface SimulationOpening {
    /** The shop the connection belongs to. */
    readonly shop: SimulationShop
    /** Which part of the shop it is: a bank account's connection, else empty. */
    readonly part: string
    /** The built-in sample data, or what a loaded file tells of the shop. */
    readonly content: ShopContent | "sample"
}

/** What a caller gives of the profile at one place; a missing field stays as it is. */
export interface ShopAccountInput {
    /** The shown name. */
    readonly name?: string
    /** A picture as a `data:` URL; null takes it away. */
    readonly logo?: string | null
    /** A picture as a `data:` URL; null takes it away. */
    readonly cover?: string | null
    /** The kind of business. */
    readonly kind?: string
    /** One or two sentences. */
    readonly description?: string
    /** What a customer reads first. */
    readonly greeting?: string
    /** A Vietnamese number, or empty. */
    readonly phone?: string
    /** The street address. */
    readonly address?: string
    /** How many people follow it. */
    readonly followers?: number
    /** The mark of a verified account. */
    readonly verified?: boolean
    /** The name in links there. */
    readonly handle?: string
}

/** What a caller gives of a bank account. */
export interface ShopBankAccountInput {
    /** The key of an account the shop has; absent for a new one. */
    readonly id?: string
    /** The short name of the bank. */
    readonly bank: string
    /** 6 to 19 digits. */
    readonly number: string
    /** The shop's name in capitals without accents when absent. */
    readonly holder?: string
}

/** What a caller gives of a shop; a missing field stays as it is. */
export interface ShopInput extends Partial<Record<ShopPlace, ShopAccountInput>> {
    /** What the simulator calls it; a new shop starts with it as its name at every place. */
    readonly name?: string
    /** The whole list; absent keeps it. */
    readonly bankAccounts?: ReadonlyArray<ShopBankAccountInput>
}
