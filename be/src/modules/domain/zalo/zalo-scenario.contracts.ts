import type { ZaloFollowBody, ZaloMessageBody, ZaloSampleBody } from "./zalo.schema"
import type { ZaloStore } from "./zalo-store.contracts"

/** The actions a story uses, each with its input. */
export interface ZaloScenarioActions {
    /** A customer writes. */
    readonly messages: ZaloMessageBody
    /** A customer follows or unfollows. */
    readonly follow: ZaloFollowBody
    /** The simulator answers in the place of an app that is not there. */
    readonly "sample-answer": ZaloSampleBody
}

/** Zalo as a story may touch it. */
export interface ZaloPlace {
    /** The vendor id. */
    readonly id: "zalo"
    /** The data of the shop's account. */
    readonly state: ZaloStore
    /** What can be done. */
    readonly actions: ZaloScenarioActions
}
