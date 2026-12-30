import { z } from "zod"
import type { ControlShopService } from "@modules/platform/simulation"
import type { McpCreateShopInput, McpLoadWorldInput, McpShopIdInput, McpUpdateShopInput } from "./mcp.contracts"
import type { McpInputSchema } from "./mcp.schema"

type ShopInput = Parameters<ControlShopService["create"]>[0]

type BankAccountInput = NonNullable<ShopInput["bankAccounts"]>[number]

/** The bounds are those of the control API's own request bodies; the rules of a shop stay in the services. */

const ID_MAX = 60
const TEXT_MAX = 400
const PICTURE_MAX = 1_400_000
const FOLLOWERS_MAX = 100_000_000
const ENTRIES_MAX = 40
const ACCOUNTS_MAX = 5

const words = z.string().max(TEXT_MAX).exactOptional()

const picture = z.string().max(PICTURE_MAX).nullable().exactOptional()

const place = z.strictObject({
    name: words.meta({ description: "The name customers see there, 1 to 60 characters." }),
    logo: picture.meta({ description: "The logo as a data: URL of a PNG, JPEG or WebP; null takes it away." }),
    cover: picture.meta({ description: "The cover as a data: URL of a PNG, JPEG or WebP; null takes it away." }),
    kind: words.meta({ description: "The kind of business." }),
    description: words.meta({ description: "One or two sentences." }),
    greeting: words.meta({ description: "What a customer reads on opening the chat." }),
    phone: words.meta({ description: "An invented Vietnamese number." }),
    address: words.meta({ description: "An invented street address." }),
    followers: z.number().int().min(0).max(FOLLOWERS_MAX).exactOptional().meta({
        description: "How many people follow it.",
    }),
    verified: z.boolean().exactOptional().meta({ description: "The vendor's mark of a verified account." }),
    handle: words.meta({ description: "The name in links, where the vendor has one." }),
})

const vendorAccount = z.strictObject({
    ...place.omit({ handle: true }).shape,
    fields: z
        .record(z.string().max(ID_MAX), z.string().max(TEXT_MAX))
        .refine((entries) => Object.keys(entries).length <= ENTRIES_MAX)
        .exactOptional()
        .meta({
            description:
                "What the vendor calls the account, by the keys of accountForm.fields. One with isSecret can be set but never read again; an empty text takes it away.",
        }),
})

const bankAccount: z.ZodType<BankAccountInput> = z.strictObject({
    id: z
        .string()
        .max(ID_MAX)
        .exactOptional()
        .meta({ description: "The id of an account to keep; absent for a new one." }),
    bank: z.string().max(ID_MAX).meta({ description: "The short name of the bank, such as Vietcombank or MBBank." }),
    number: z.string().max(ID_MAX).meta({ description: "An invented account number, 6 to 19 digits." }),
    holder: words.meta({ description: "The name it is registered under; made from the shop's name when absent." }),
})

const profile = z.strictObject({
    facebook: place
        .exactOptional()
        .meta({ description: "What it shows at Facebook and Instagram; fields left out stay as they are." }),
    zalo: place.exactOptional().meta({ description: "What it shows at Zalo; fields left out stay as they are." }),
    tiktok: place.exactOptional().meta({ description: "What it shows at TikTok; fields left out stay as they are." }),
    google: place.exactOptional().meta({ description: "What it shows at Google; fields left out stay as they are." }),
    telegram: place
        .exactOptional()
        .meta({ description: "What it shows at Telegram; fields left out stay as they are." }),
    places: z
        .record(z.string().max(ID_MAX), vendorAccount)
        .refine((entries) => Object.keys(entries).length <= ENTRIES_MAX)
        .exactOptional()
        .meta({
            description:
                "What it has at the other vendors, by vendor id; list_vendors says in accountForm which vendors take one and which fields.",
        }),
    bankAccounts: z.array(bankAccount).max(ACCOUNTS_MAX).exactOptional().meta({
        description:
            "The whole list of bank accounts at SePay, 1 to 5; an account left out is removed with its transfers.",
    }),
})

const shop = z.string().max(ID_MAX).meta({ description: "A shop id from list_shops." })

/** The input of `create_shop`. */
export const mcpCreateShopInput: McpInputSchema<McpCreateShopInput> = z.strictObject({
    name: z
        .string()
        .max(TEXT_MAX)
        .meta({ description: "An invented name, 1 to 60 characters; every vendor shows it." }),
    ...profile.shape,
})

/** The input of `update_shop`. */
export const mcpUpdateShopInput: McpInputSchema<McpUpdateShopInput> = z.strictObject({
    shop,
    name: words.meta({ description: "What the simulator calls the shop; no vendor shows it." }),
    ...profile.shape,
})

/** The input of `delete_shop`. */
export const mcpShopIdInput: McpInputSchema<McpShopIdInput> = z.strictObject({ shop })

/** The input of `load_world`. */
export const mcpLoadWorldInput: McpInputSchema<McpLoadWorldInput> = z.strictObject({
    world: z.looseObject({ apiSimWorld: z.number() }).meta({
        description:
            "The world file: {apiSimWorld: 1, people: [{id, name}], shops: [{id, name, ...}]}, as the guide page Shops describes it.",
    }),
    check: z.boolean().optional().meta({ description: "True only reads the file and lists its mistakes." }),
})
