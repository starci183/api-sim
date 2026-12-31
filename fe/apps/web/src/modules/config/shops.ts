/** The limits the control API holds a shop to; the web checks them before it sends. */
export const SHOP_LIMITS = {
    shops: 10,
    name: 60,
    kind: 60,
    description: 300,
    greeting: 300,
    address: 200,
    followers: 100_000_000,
    bankAccounts: 5,
    holder: 60,
} as const

/** A picture of a shop: PNG, JPEG or WebP, at most 1 MB as bytes. */
export const SHOP_PICTURE_TYPES: ReadonlyArray<string> = ["image/png", "image/jpeg", "image/webp"]

/** The biggest picture file in bytes. */
export const SHOP_PICTURE_BYTES = 1_000_000

/** The biggest world file in bytes. */
export const WORLD_FILE_BYTES = 8_000_000

/** The banks a made up account can be at. */
export const SHOP_BANKS = [
    "Vietcombank",
    "VietinBank",
    "BIDV",
    "Agribank",
    "Techcombank",
    "MBBank",
    "ACB",
    "VPBank",
    "TPBank",
    "Sacombank",
] as const

/** Where a kept picture is read from, on this origin. */
export const shopPictureUrl = (id: string): string => `/_sim/pictures/${encodeURIComponent(id)}`

/** The colours of a shop without a picture, ink on ground reversed, which no played person can have. */
export const SHOP_TONE = { soft: "var(--foreground)", ink: "var(--background)" } as const
