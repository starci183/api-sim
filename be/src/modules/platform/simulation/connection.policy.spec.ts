import { Test } from "@nestjs/testing"
import { connectionId, partOfConnection, shopOfConnection } from "./connection.policy"

const SUBJECT: unique symbol = Symbol("simulation.connection.policy")

/** The functions under test. */
interface Subject {
    readonly connectionId: typeof connectionId
    readonly partOfConnection: typeof partOfConnection
    readonly shopOfConnection: typeof shopOfConnection
}

describe("the key of a connection", () => {
    it.each([
        ["tiem-mau", "", "tiem-mau"],
        ["tiem-mau", "0000555501", "tiem-mau:0000555501"],
    ])("of shop %s and part %j is %s, and tells both again", async (shop, part, key) => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: SUBJECT, useValue: { connectionId, partOfConnection, shopOfConnection } }],
        }).compile()
        const policy = moduleRef.get<Subject>(SUBJECT)

        expect(policy.connectionId(shop, part)).toBe(key)
        expect([policy.shopOfConnection(key), policy.partOfConnection(key)]).toEqual([shop, part])
    })
})
