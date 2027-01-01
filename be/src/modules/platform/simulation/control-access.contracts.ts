import type { Principal } from "@modules/platform/cqrs"

/** Who calls a control door, as far as the rules of ownership read it: a person, or an access key of theirs. */
export type ControlCaller = Pick<Principal, "id" | "accessKeyId">

/** What says whose a shop or a made-up person is. */
export interface Owned {
    /** The account it belongs to; absent for one everybody on a shared installation has. */
    readonly ownerId?: string
    /** The access key that made it. */
    readonly madeByKey?: string
}

/** The mark of ownership a new thing gets: none on a shared installation. */
export type OwnerMark = Pick<Owned, "ownerId">

/** What the screens need to know of the person who looks at them. */
export interface ControlViewer {
    /** The id of the account, which `SIM_OPERATORS` names. */
    readonly id: string
    /** Whether the person may do what changes everybody's simulator: the clock, a world file, a reset of everything. */
    readonly isOperator: boolean
    /** Whether everybody here sees and changes the same shops. */
    readonly isShared: boolean
}
