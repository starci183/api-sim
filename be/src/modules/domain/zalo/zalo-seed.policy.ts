import type { ZaloTemplate, ZaloTemplateParam } from "./zalo.contracts"
import type { ZaloStore } from "./zalo-store.contracts"
import { zaloUserId } from "./zalo-secret.policy"
import { ZALO_DAILY_QUOTA, ZALO_OA_ID } from "./zalo.templates"
import { ZALO_MESSAGES } from "./messages/zalo.messages"

const HOUR_MS = 3_600_000

const words = (key: string): string => ZALO_MESSAGES.vi[key] ?? ""

const param = (name: string, type: ZaloTemplateParam["type"] = "STRING"): ZaloTemplateParam => ({
    name,
    required: true,
    type,
    maxLength: 30,
})

const template = (
    id: string,
    key: string,
    status: ZaloTemplate["status"],
    params: ReadonlyArray<ZaloTemplateParam>,
): ZaloTemplate => ({ id, name: words(`seed.${key}`), status, body: words(`seed.${key}Body`), params })

/** The sample data: the shop, one customer who wrote an hour ago and three templates. */
export const zaloSeed = (now: Date): ZaloStore => {
    const at = new Date(now.getTime() - HOUR_MS).toISOString()
    return {
        account: { id: ZALO_OA_ID, name: words("seed.oaName"), description: words("seed.oaDescription") },
        conversations: [
            {
                profileId: "p-an",
                userId: zaloUserId("oa", "p-an"),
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
                        at,
                        seenAt: null,
                        deliveryId: null,
                    },
                ],
            },
        ],
        templates: [
            template("500001", "templateReminder", "ENABLE", [
                param("customer_name"),
                param("date", "DATE"),
                param("code"),
            ]),
            template("500002", "templateReceipt", "ENABLE", [param("customer_name"), param("amount", "CURRENCY")]),
            template("500003", "templatePromotion", "PENDING_REVIEW", [param("customer_name")]),
        ],
        templateMessages: [],
        remainingQuota: ZALO_DAILY_QUOTA,
        signInRequests: [],
        codes: [],
        tokens: null,
        uploads: [],
    }
}
