import { z } from "zod"
import { PROFILE_COLORS } from "./profile.policy"
import { SHOP_PICTURE_MAX_URL_LENGTH } from "./shop-picture.policy"
import {
    SHOP_BANK_ACCOUNTS_MAX,
    SHOP_BANK_NUMBER,
    SHOP_BANKS,
    SHOP_FOLLOWERS_MAX,
    SHOP_HANDLE,
    SHOP_ID,
    SHOP_TEXT_MAX,
    SHOPS_MAX,
} from "./shop.policy"
import type { WorldFile } from "./world.contracts"
import { WORLD_LIMITS as MAX } from "./world-limits.policy"

const AMOUNT_MAX = 1_000_000_000_000
const STARS_MAX = 5
const PICTURE_NAME_MAX = 60
const FIELD_MAX = 60
const VALUE_MAX = 2000
const TIME_MAX = 40

const id = z.string().max(FIELD_MAX).regex(SHOP_ID)
const short = z.string().max(FIELD_MAX)
const at = z.string().max(TIME_MAX)
const amount = z.number().int().min(1).max(AMOUNT_MAX)
const pictureName = z.string().min(1).max(PICTURE_NAME_MAX)

/** The fields of a profile; a shop gives them for every place at once, a place for itself. */
const profile = z.strictObject({
    name: z.string().trim().min(1).max(SHOP_TEXT_MAX.name).optional(),
    kind: z.string().trim().max(SHOP_TEXT_MAX.kind).optional(),
    description: z.string().trim().max(SHOP_TEXT_MAX.description).optional(),
    greeting: z.string().trim().max(SHOP_TEXT_MAX.greeting).optional(),
    phone: z.string().max(FIELD_MAX).optional(),
    address: z.string().trim().max(SHOP_TEXT_MAX.address).optional(),
    followers: z.number().int().min(0).max(SHOP_FOLLOWERS_MAX).optional(),
    verified: z.boolean().optional(),
    logo: pictureName.optional(),
    cover: pictureName.optional(),
})

const place = z.strictObject({ ...profile.shape, handle: z.string().max(FIELD_MAX).regex(SHOP_HANDLE).optional() })

const vendorPlace = z.strictObject({
    ...profile.shape,
    fields: z
        .record(short, z.string().max(VALUE_MAX))
        .refine((entries) => Object.keys(entries).length <= MAX.keys)
        .optional(),
})

const person = z.strictObject({
    id,
    name: z.string().trim().min(1).max(FIELD_MAX),
    email: short.optional(),
    phone: short.optional(),
    color: z.enum(PROFILE_COLORS).optional(),
})

const reply = z.strictObject({ from: id, text: z.string().trim().min(1).max(MAX.commentText), at })

const comment = z.strictObject({ ...reply.shape, replies: z.array(reply).max(MAX.replies).optional() })

const post = z.strictObject({
    on: z.enum(["facebook", "instagram"]),
    text: z.string().max(MAX.text),
    picture: pictureName.optional(),
    likes: z.number().int().min(0).max(SHOP_FOLLOWERS_MAX).optional(),
    at,
    comments: z.array(comment).max(MAX.comments).optional(),
})

const message = z.strictObject({
    from: z.enum(["customer", "shop"]),
    text: z.string().max(MAX.text).optional(),
    picture: pictureName.optional(),
    at,
})

const conversation = z.strictObject({
    on: z.enum(["zalo", "facebook", "instagram", "telegram"]),
    person: id,
    messages: z.array(message).min(1).max(MAX.messages),
})

const review = z.strictObject({
    person: id.optional(),
    name: z.string().trim().min(1).max(FIELD_MAX).optional(),
    stars: z.number().int().min(1).max(STARS_MAX),
    text: z.string().trim().max(MAX.reviewText).optional(),
    at,
    reply: z.strictObject({ text: z.string().trim().min(1).max(MAX.reviewText), at }).optional(),
})

const bankAccount = z.strictObject({
    id: z.string().min(1).max(FIELD_MAX).optional(),
    bank: z.enum(SHOP_BANKS),
    number: z.string().max(FIELD_MAX).regex(SHOP_BANK_NUMBER),
    holder: z.string().trim().min(1).max(SHOP_TEXT_MAX.name).optional(),
    balance: z.number().int().min(0).max(AMOUNT_MAX).optional(),
    connection: z
        .string()
        .max(FIELD_MAX)
        .regex(/^[A-Za-z0-9-]*$/)
        .optional(),
})

const transaction = z.strictObject({
    account: z.string().max(FIELD_MAX).optional(),
    amount,
    direction: z.enum(["in", "out"]).optional(),
    content: z.string().max(MAX.transferText),
    at,
})

const keys = z.strictObject({
    vendor: short,
    account: short.optional(),
    webhookUrl: z.string().max(VALUE_MAX).optional(),
    values: z
        .record(short, z.string().max(VALUE_MAX))
        .refine((entries) => Object.keys(entries).length <= MAX.keys)
        .optional(),
})

const shop = z.strictObject({
    ...profile.shape,
    id,
    name: z.string().trim().min(1).max(SHOP_TEXT_MAX.name),
    facebook: place.optional(),
    zalo: place.optional(),
    tiktok: place.optional(),
    google: place.optional(),
    telegram: place.optional(),
    places: z
        .record(short, vendorPlace)
        .refine((entries) => Object.keys(entries).length <= MAX.keys)
        .optional(),
    bankAccounts: z.array(bankAccount).min(1).max(SHOP_BANK_ACCOUNTS_MAX).optional(),
    posts: z.array(post).max(MAX.posts).optional(),
    conversations: z.array(conversation).max(MAX.conversations).optional(),
    reviews: z.array(review).max(MAX.reviews).optional(),
    transactions: z.array(transaction).max(MAX.transactions).optional(),
    keys: z.array(keys).max(MAX.keys).optional(),
})

/** A world file: its shape and the limits of every field; what one part says of another is checked after it. */
export const worldFileSchema: z.ZodType<WorldFile> = z.strictObject({
    apiSimWorld: z.literal(MAX.version),
    name: z.string().trim().max(FIELD_MAX).optional(),
    people: z.array(person).min(1).max(MAX.people),
    pictures: z
        .record(pictureName, z.string().max(SHOP_PICTURE_MAX_URL_LENGTH))
        .refine((entries) => Object.keys(entries).length <= MAX.pictures)
        .optional(),
    shops: z.array(shop).min(1).max(SHOPS_MAX),
})

/** One finding of the schema. */
export type WorldIssue = z.core.$ZodIssue
