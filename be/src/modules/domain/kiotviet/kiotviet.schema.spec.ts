import { Test } from "@nestjs/testing"
import { sellSchema, webhookSchema } from "./kiotviet.schema"

const SUBJECT: unique symbol = Symbol("kiotviet.schema")

/** The shapes checked here. */
interface Subject {
    readonly sellSchema: typeof sellSchema
    readonly webhookSchema: typeof webhookSchema
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ({ sellSchema, webhookSchema }) }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the shapes of what comes in", () => {
    it("reads an id from a number or its text and refuses a stranger's key", async () => {
        const { sellSchema } = await build()

        expect(sellSchema.parse({ branchId: 41001, productId: "5200001", quantity: "2" })).toEqual({
            branchId: "41001",
            productId: "5200001",
            quantity: 2,
        })
        expect(sellSchema.safeParse({ branchId: 1, productId: 1, quantity: 1, extra: true }).success).toBe(false)
    })

    it("takes only a web address for a registration", async () => {
        const { webhookSchema } = await build()
        const given = (Url: string) => webhookSchema.safeParse({ Webhook: { Type: "order.update", Url } }).success

        expect([given("https://example.test/hook"), given("ftp://example.test/hook")]).toEqual([true, false])
    })
})
