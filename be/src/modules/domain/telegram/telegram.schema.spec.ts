import {
    telegramBlockSchema,
    telegramCommandsSchema,
    telegramEntitiesSchema,
    telegramKindsSchema,
    telegramMarkupSchema,
    telegramMembershipSchema,
    telegramMessageSchema,
    telegramPressSchema,
    telegramReplySchema,
    telegramScopeSchema,
    telegramStartSchema,
} from "./telegram.schema"

describe("the parameters of the Bot API", () => {
    it("take the documented shapes", () => {
        const inline_keyboard = [[{ text: "a", web_app: { url: "x" } }]]

        expect(telegramMarkupSchema.parse({ inline_keyboard })).toEqual({ inline_keyboard })
        expect(telegramReplySchema.safeParse({ message_id: 1, quote: "a" }).success).toBe(true)
        expect(telegramScopeSchema.safeParse({ type: "chat", chat_id: "-1" }).success).toBe(true)
        expect(telegramKindsSchema.safeParse([]).success).toBe(true)
        expect(telegramCommandsSchema.safeParse([{ command: "a", description: "b" }]).success).toBe(true)
    })

    it("refuse other ones", () => {
        expect(telegramEntitiesSchema.safeParse([{ type: "bold", offset: -1, length: 1 }]).success).toBe(false)
        expect(telegramReplySchema.safeParse({}).success).toBe(false)
        expect(telegramScopeSchema.safeParse({ type: "friends" }).success).toBe(false)
        expect(telegramKindsSchema.safeParse("message").success).toBe(false)
    })
})

describe("the bodies of the actions", () => {
    it("take what a form sends and nothing unknown", () => {
        const buttonId = "2.0.0"

        expect(telegramMessageSchema.safeParse({ profileId: "p-an", image: true }).success).toBe(true)
        expect(telegramPressSchema.safeParse({ buttonId }).success).toBe(true)
        expect(telegramMembershipSchema.safeParse({ groupId: "-1", profileId: "p-an" }).success).toBe(true)
        expect(telegramBlockSchema.safeParse({ profileId: "p-an", isBlocked: false }).success).toBe(true)
        expect(telegramPressSchema.safeParse({ buttonId, more: 1 }).success).toBe(false)
    })

    it("hold the parameter of a link to its documented letters", () => {
        const start = (payload: string) => telegramStartSchema.safeParse({ profileId: "p-an", payload }).success

        expect([start("a_B-9"), start("a b"), start("a".repeat(65))]).toEqual([true, false, false])
    })
})
