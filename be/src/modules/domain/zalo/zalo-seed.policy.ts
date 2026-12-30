import { numberFrom } from "@modules/platform/primitives"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import type { ZaloConversation, ZaloTemplate, ZaloTemplateParam } from "./zalo.contracts"
import type { ZaloStore } from "./zalo-store.contracts"
import { zaloUserId } from "./zalo-secret.policy"
import { ZALO_DAILY_QUOTA, ZALO_OA_ID, ZALO_SAMPLE_SHOP } from "./zalo.templates"
import { ZALO_MESSAGES } from "./messages/zalo.messages"

type Opening = Parameters<SimulationVendor["seed"]>[1]

type Shop = Opening["shop"]

type OldConversation = Exclude<Opening["content"], "sample">["conversations"][number]

const HOUR_MS = 3_600_000
const OA_DIGITS = 18

const words = (key: string): string => ZALO_MESSAGES.vi[key] ?? ""

const param = (name: string, type: ZaloTemplateParam["type"] = "STRING"): ZaloTemplateParam => ({
    name,
    required: true,
    type,
    maxLength: 30,
})

/** The three templates of a shop, which name it. */
const templatesOf = (name: string): Array<ZaloTemplate> => {
    const template = (
        id: string,
        key: string,
        status: ZaloTemplate["status"],
        params: ReadonlyArray<ZaloTemplateParam>,
    ): ZaloTemplate => ({
        id,
        name: words(`seed.${key}`),
        status,
        body: words(`seed.${key}Body`).replaceAll(words("seed.oaName"), () => name),
        params,
    })
    return [
        template("500001", "templateReminder", "ENABLE", [
            param("customer_name"),
            param("date", "DATE"),
            param("code"),
        ]),
        template("500002", "templateReceipt", "ENABLE", [param("customer_name"), param("amount", "CURRENCY")]),
        template("500003", "templatePromotion", "PENDING_REVIEW", [param("customer_name")]),
    ]
}

/** The conversation of the sample: one follower who wrote an hour ago. */
const sampleChat = (now: Date, shopId: string): ZaloConversation => {
    const at = new Date(now.getTime() - HOUR_MS).toISOString()
    return {
        profileId: "p-an",
        userId: zaloUserId("oa", "p-an", shopId),
        following: true,
        lastCustomerAt: at,
        messages: [
            {
                id: "seed-hello",
                from: "customer",
                kind: "text",
                text: words("seed.customerHello"),
                url: null,
                fileName: null,
                location: null,
                buttons: [],
                at,
                seenAt: null,
                deliveryId: null,
            },
        ],
    }
}

/** An old conversation of a loaded file. Its customer follows, and has read what the shop wrote. */
const oldChat = ({ personId, messages }: OldConversation, shopId: string): ZaloConversation => ({
    profileId: personId,
    userId: zaloUserId("oa", personId, shopId),
    following: true,
    lastCustomerAt: messages.findLast(({ from }) => from === "customer")?.at ?? null,
    messages: messages.map(({ from, text, picture, at }, index) => ({
        id: `old-${numberFrom(OA_DIGITS, shopId, personId, String(index))}`,
        from: from === "customer" ? "customer" : "oa",
        kind: picture === null ? "text" : "image",
        text: text === "" ? null : text,
        url: picture,
        fileName: null,
        location: null,
        buttons: [],
        at,
        seenAt: from === "customer" ? null : at,
        deliveryId: null,
    })),
})

/** Shows the shop as it is now: the account and the templates that name it. */
export const zaloDress = (state: ZaloStore, { id, name: shopName }: Shop, place: Opening["place"]): void => {
    const { name = shopName, description = "" } = place ?? {}
    const oaId = id === ZALO_SAMPLE_SHOP ? ZALO_OA_ID : `4${numberFrom(OA_DIGITS, "zalo-oa", id)}`
    state.account = { id: oaId, name, description }
    state.templates = templatesOf(name)
}

/** The data a shop starts with: its conversations and three templates. No app is connected. */
export const zaloSeed = (now: Date, { shop, place, content }: Opening): ZaloStore => {
    const conversations =
        content === "sample"
            ? [sampleChat(now, shop.id)]
            : content.conversations.filter(({ on }) => on === "zalo").map((chat) => oldChat(chat, shop.id))
    const state: ZaloStore = {
        account: { id: "", name: "", description: "" },
        conversations,
        templates: [],
        templateMessages: [],
        remainingQuota: ZALO_DAILY_QUOTA,
        signInRequests: [],
        codes: [],
        tokens: null,
        uploads: [],
        followersAtStart: conversations.length,
    }
    zaloDress(state, shop, place)
    return state
}
