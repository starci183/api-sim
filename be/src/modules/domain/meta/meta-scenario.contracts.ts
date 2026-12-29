import type {
    MetaCommentChangeInput,
    MetaCommentInput,
    MetaMessageInput,
    MetaSampleInput,
    MetaState,
} from "./meta.contracts"

/** The actions a story uses, each with its input. */
export interface MetaScenarioActions {
    /** A customer writes in Messenger or on Instagram. */
    readonly messages: MetaMessageInput
    /** A customer comments on a post. */
    readonly comments: MetaCommentInput
    /** The author changes a comment. */
    readonly "comments-edit": MetaCommentChangeInput
    /** The simulator answers in the place of an app. */
    readonly "sample-answer": MetaSampleInput
}

/** Facebook and Instagram as a story may touch them. */
export interface MetaPlace {
    /** The vendor id. */
    readonly id: "meta"
    /** The posts and chats of the shop. */
    readonly state: MetaState
    /** What can be done. */
    readonly actions: MetaScenarioActions
}
