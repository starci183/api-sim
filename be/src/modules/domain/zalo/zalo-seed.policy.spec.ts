import { Test } from "@nestjs/testing"
import { zaloSeed } from "./zalo-seed.policy"

const SUBJECT: unique symbol = Symbol("zalo.seed.policy")

/** The function under test. */
interface Subject {
    readonly zaloSeed: typeof zaloSeed
}

/** The function of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { zaloSeed } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the Zalo sample data", () => {
    it("has a follower who wrote an hour ago, inside the reply window", async () => {
        const subject = await build()

        const [chat] = subject.zaloSeed(new Date("2026-01-15T03:00:00.000Z")).conversations

        expect(chat).toMatchObject({
            profileId: "p-an",
            following: true,
            lastCustomerAt: "2026-01-15T02:00:00.000Z",
            messages: [{ from: "customer", at: "2026-01-15T02:00:00.000Z", seenAt: null }],
        })
    })

    it("survives JSON, has no connected app and only words that exist", async () => {
        const subject = await build()

        const state = subject.zaloSeed(new Date("2026-01-15T03:00:00.000Z"))

        await expect(new Response(JSON.stringify(state)).json()).resolves.toEqual(state)
        expect([state.tokens, state.codes, state.templateMessages, state.uploads]).toEqual([null, [], [], []])
        expect([state.account.name, ...state.templates.flatMap((one) => [one.name, one.body])]).not.toContain("")
    })

    it("names in each template body exactly its parameters", async () => {
        const subject = await build()

        const { templates } = subject.zaloSeed(new Date("2026-01-15T03:00:00.000Z"))

        for (const one of templates.filter((template) => template.status === "ENABLE"))
            expect([...one.body.matchAll(/<(\w+)>/g)].map((found) => found[1]).toSorted()).toEqual(
                one.params.map((param) => param.name).toSorted(),
            )
    })
})
