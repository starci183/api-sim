import type { ShopPlace } from "./shops"
import type { VendorId } from "./vendors"

/** A field of a shop's profile that a tab offers. */
export type ProfileFieldName =
    | "logo"
    | "cover"
    | "name"
    | "kind"
    | "description"
    | "greeting"
    | "phone"
    | "address"
    | "followers"
    | "verified"
    | "handle"

/** How a field is edited. */
export type SetupFieldKind = "picture" | "text" | "long" | "number" | "switch"

/** How each field is edited. */
export const PROFILE_FIELD_KINDS: Readonly<Record<ProfileFieldName, SetupFieldKind>> = {
    logo: "picture",
    cover: "picture",
    name: "text",
    kind: "text",
    description: "long",
    greeting: "long",
    phone: "text",
    address: "text",
    followers: "number",
    verified: "switch",
    handle: "text",
}

/** One group of what customers see at a vendor: its heading is `workbench.setup.sections.<id>`. */
export interface SetupSection {
    readonly id: string
    readonly place: ShopPlace
    readonly fields: ReadonlyArray<ProfileFieldName>
}

/**
 * What customers see at each vendor, in the order its tab shows it. SePay shows the bank accounts instead. A new vendor
 * is one entry here and its words under `workbench.setup.fields.<vendor>`.
 */
export const SETUP_SECTIONS: Readonly<Record<VendorId, ReadonlyArray<SetupSection>>> = {
    agoda: [],
    zalo: [
        {
            id: "oa",
            place: "zalo",
            fields: ["logo", "cover", "name", "greeting", "verified", "kind", "description", "followers"],
        },
    ],
    meta: [
        {
            id: "page",
            place: "facebook",
            fields: [
                "logo",
                "cover",
                "name",
                "kind",
                "followers",
                "verified",
                "description",
                "phone",
                "address",
                "greeting",
            ],
        },
        { id: "instagram", place: "facebook", fields: ["handle"] },
    ],
    tiktok: [
        {
            id: "account",
            place: "tiktok",
            fields: ["logo", "name", "handle", "description", "followers", "verified"],
        },
    ],
    google: [{ id: "place", place: "google", fields: ["name", "phone", "address"] }],
    sepay: [],
    // Booking.com has no profile of a shop yet: the engine keeps none for it
    booking: [],
    misa: [],
    ezcloud: [],
    ipos: [],
    // the store's name is a setting of what connects the app
    kiotviet: [],
    // the simulator keeps no profile of a shop at these two: only what connects the app stands on their tab
    haravan: [],
    sapo: [],
    // a CRM shows its customers nothing: only what connects the app
    dynamics365: [],
    telegram: [{ id: "bot", place: "telegram", fields: ["logo", "name", "handle"] }],
    // a hotel shows only the shop's own name at these two
    traveloka: [],
    trip: [],
}
