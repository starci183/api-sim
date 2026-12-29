/** The six simulated vendors: the ids the control API knows. */
export const VENDOR_IDS = ["sepay", "meta", "google", "tiktok", "zalo", "telegram"] as const

/** One simulated vendor's id. */
export type VendorId = (typeof VENDOR_IDS)[number]

/** The vendor names as plain text: a name is never a translation and never a logo. */
export const VENDOR_NAMES: Readonly<Record<VendorId, string>> = {
    sepay: "SePay",
    meta: "Facebook & Instagram",
    google: "Google",
    tiktok: "TikTok",
    zalo: "Zalo",
    telegram: "Telegram",
}

/** Who sends the webhooks and answers the calls: the company, where the page is named after its products. */
export const VENDOR_COMPANIES: Readonly<Record<VendorId, string>> = { ...VENDOR_NAMES, meta: "Meta" }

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

/** The fixed ending of every profile's address: it can reach nobody. */
export const EMAIL_ENDING = "@example.test"

/** The number the server stores: `84` first and digits only, with a leading 0 or +84 read the same way. */
export const toStoredPhone = (typed: string): string => typed.replaceAll(/[\s.+-]/g, "").replace(/^0/, "84")
