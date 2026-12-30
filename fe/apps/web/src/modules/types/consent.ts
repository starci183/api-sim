import type { VendorId } from "@/modules/config"

/** The vendors that show a permission page. */
export type ConsentVendorId = Exclude<
    VendorId,
    | "sepay"
    | "telegram"
    | "agoda"
    | "expedia"
    | "kiotviet"
    | "misa"
    | "ezcloud"
    | "ipos"
    | "booking"
    | "traveloka"
    | "trip"
    | "dynamics365"
>

/** One Page of the sample business the person may hand to the app. */
export interface ConsentPage {
    readonly id: string
    readonly name: string
    /** The handle of the linked Instagram account, without the `@`; empty without one. */
    readonly instagram: string
}

/** The Official Account a permission is given for. */
export interface ConsentAccount {
    readonly id: string
    readonly name: string
}

/** One request an app opened and nobody has answered, as the permission page draws it. */
export interface ConsentRequest {
    readonly id: string
    readonly clientId: string
    readonly redirectUri: string
    /** The scopes the person is asked for; empty at a vendor that sends none. */
    readonly scopes: ReadonlyArray<string>
    /** The email the app suggests; empty when it suggests nobody. */
    readonly loginHint: string
    /** True when the app asks to keep working while the person is away. */
    readonly isOffline: boolean
}

/** What one vendor's state holds for its permission pages. */
export interface ConsentState {
    readonly requests: ReadonlyArray<ConsentRequest>
    readonly pages: ReadonlyArray<ConsentPage>
    readonly account: ConsentAccount | undefined
}

/** What the person chose, before it is shaped for a vendor. */
export interface ConsentChoice {
    readonly requestId: string
    readonly allow: boolean
    readonly profileId: string
    readonly pageIds: ReadonlyArray<string>
    readonly scopes: ReadonlyArray<string>
}

/** The body of `POST /_sim/:vendor/sign-in`; each vendor accepts only its own keys. */
export interface ConsentAnswer {
    readonly requestId: string
    readonly allow: boolean
    readonly profileId?: string
    readonly pageIds?: ReadonlyArray<string>
    readonly scopes?: ReadonlyArray<string>
}
