/** The shape of a picture where it stands, painted by the sheet of that app. */
export const PHONE_PICTURE = {
    messenger: "messenger-phone__picture",
    instagram: "instagram-phone__picture",
    cover: "facebook-phone__cover",
    post: "facebook-phone__photo",
    zalo: "zalo-phone__picture",
    zaloSticker: "zalo-phone__sticker",
} as const

/** Where a picture stands. */
export type PhonePictureShape = keyof typeof PHONE_PICTURE
