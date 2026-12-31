/** The groups the vendors stand in, in the order every list of vendors shows them. */
export const VENDOR_GROUP_IDS = ["social", "travel", "sales", "crm"] as const

/** One group of vendors: its words are `app.shell.groups.<id>`. */
export type VendorGroupId = (typeof VENDOR_GROUP_IDS)[number]

/** What the tool knows of a vendor beside its id. */
interface VendorEntry {
    /** The name as plain text: a name is never a translation and never a logo. */
    readonly name: string
    /** Who sends the webhooks and answers the calls: the company, where the page is named after its products. */
    readonly company: string
    readonly group: VendorGroupId
    /** True where only a pair of keys is kept: no address to call, no webhook and nothing to try. */
    readonly keysOnly?: boolean
    /** True where an app registers its webhooks by call: the settings have no webhook address. */
    readonly registersWebhooksByCall?: true
}

/** The simulated vendors, by the ids the control API knows and in the order every list shows them. */
export const VENDOR_IDS = [
    "zalo",
    "meta",
    "telegram",
    "tiktok",
    "google",
    "agoda",
    "expedia",
    "booking",
    "traveloka",
    "trip",
    "ezcloud",
    "kiotviet",
    "haravan",
    "sapo",
    "sepay",
    "ipos",
    "misa",
    "dynamics365",
] as const

/** One simulated vendor's id. */
export type VendorId = (typeof VENDOR_IDS)[number]

/** A vendor that publishes no API: a shop only keeps a pair of keys there. */
export type KeyVendorId = "ezcloud" | "ipos"

/** The product's own name, the same in every language. */
const MISA_NAME = "MISA AMIS"

/** The company behind Expedia, the same in every language. */
const EXPEDIA_GROUP = "Expedia Group"

/** What the tool knows of each vendor: its group decides under which heading it stands in every list. */
export const VENDORS: Readonly<Record<VendorId, VendorEntry>> = {
    zalo: { name: "Zalo", company: "Zalo", group: "social" },
    meta: { name: "Facebook & Instagram", company: "Meta", group: "social" },
    telegram: { name: "Telegram", company: "Telegram", group: "social" },
    tiktok: { name: "TikTok", company: "TikTok", group: "social" },
    google: { name: "Google", company: "Google", group: "social" },
    agoda: { name: "Agoda", company: "Agoda", group: "travel" },
    expedia: { name: "Expedia", company: EXPEDIA_GROUP, group: "travel" },
    booking: { name: "Booking.com", company: "Booking.com", group: "travel" },
    traveloka: { name: "Traveloka", company: "Traveloka", group: "travel" },
    trip: { name: "Trip.com", company: "Trip.com", group: "travel" },
    kiotviet: { name: "KiotViet", company: "KiotViet", group: "sales", registersWebhooksByCall: true },
    haravan: { name: "Haravan", company: "Haravan", group: "sales" },
    sapo: { name: "Sapo", company: "Sapo", group: "sales", registersWebhooksByCall: true },
    sepay: { name: "SePay", company: "SePay", group: "sales" },
    ipos: { name: "iPOS.vn", company: "iPOS.vn", group: "sales", keysOnly: true },
    ezcloud: { name: "ezCloud", company: "ezCloud", group: "travel", keysOnly: true },
    misa: { name: MISA_NAME, company: "MISA", group: "crm" },
    dynamics365: { name: "Dynamics 365", company: "Microsoft", group: "crm" },
}

/** True for the id of a vendor the simulator has. */
export const isVendorId = (id: string): id is VendorId => Object.hasOwn(VENDORS, id)

/** The vendors the simulator answers for: every one but those that only keep a pair of keys. */
export const API_VENDOR_IDS: ReadonlyArray<VendorId> = VENDOR_IDS.filter((id) => VENDORS[id].keysOnly !== true)

/** The vendors of one group. */
interface VendorGroup {
    readonly id: VendorGroupId
    readonly vendors: ReadonlyArray<VendorId>
}

/** The vendors group by group; a group without a vendor is left out. */
export const VENDOR_GROUPS: ReadonlyArray<VendorGroup> = VENDOR_GROUP_IDS.map((group) => ({
    id: group,
    vendors: VENDOR_IDS.filter((id) => VENDORS[id].group === group),
})).filter((group) => group.vendors.length > 0)

/** The domain of the public copy of the simulator: every vendor answers on its own name under it. */
const PUBLIC_DOMAIN = "api-sim.starci.org"

/** The public address of one vendor. */
export const vendorPublicUrl = (vendor: VendorId): string => `https://${vendor}.${PUBLIC_DOMAIN}`

/** The colours a profile's avatar can have. */
export const PROFILE_COLORS = ["teal", "blue", "violet", "pink", "red", "orange", "amber", "green"] as const

/** The avatar of one colour: its plate, its letters and the dot in the picker, as palette variables. */
interface ProfileTone {
    readonly soft: `var(--${string})`
    readonly ink: `var(--${string})`
    readonly swatch: `var(--${string})`
}

/** The colours of each avatar. The names are written out so the stylesheet keeps the variables. */
export const PROFILE_TONES: Readonly<Record<(typeof PROFILE_COLORS)[number], ProfileTone>> = {
    teal: { soft: "var(--color-teal-100)", ink: "var(--color-teal-800)", swatch: "var(--color-teal-600)" },
    blue: { soft: "var(--color-blue-100)", ink: "var(--color-blue-800)", swatch: "var(--color-blue-600)" },
    violet: { soft: "var(--color-violet-100)", ink: "var(--color-violet-800)", swatch: "var(--color-violet-600)" },
    pink: { soft: "var(--color-pink-100)", ink: "var(--color-pink-800)", swatch: "var(--color-pink-600)" },
    red: { soft: "var(--color-red-100)", ink: "var(--color-red-800)", swatch: "var(--color-red-600)" },
    orange: { soft: "var(--color-orange-100)", ink: "var(--color-orange-800)", swatch: "var(--color-orange-600)" },
    amber: { soft: "var(--color-amber-100)", ink: "var(--color-amber-800)", swatch: "var(--color-amber-600)" },
    green: { soft: "var(--color-green-100)", ink: "var(--color-green-800)", swatch: "var(--color-green-600)" },
}

/** The avatar of a played person, by the colour they were given; the same everywhere the person is shown. */
export const personToneOf = (color: string | undefined): ProfileTone =>
    PROFILE_TONES[PROFILE_COLORS.find((each) => each === color) ?? PROFILE_COLORS[0]]

/** What a person is called under their disc: the last word of the name, which is the given name here. */
export const shortNameOf = (name: string): string => name.trim().split(/\s+/).at(-1) ?? name

/** The fixed ending of every profile's address: it can reach nobody. */
export const EMAIL_ENDING = "@example.test"

/** The number the server stores: `84` first and digits only, with a leading 0 or +84 read the same way. */
export const toStoredPhone = (typed: string): string => typed.replaceAll(/[\s.+-]/g, "").replace(/^0/, "84")

/** The base address the app of one shop calls. Sapo gives every shop a host of its own: here the shop's id stands after the vendor's address. */
export const callAddressOf = (vendor: VendorId, shopId: string | undefined, origin: string): string =>
    vendor === "sapo" && shopId !== undefined ? `${origin}/${shopId}` : origin
