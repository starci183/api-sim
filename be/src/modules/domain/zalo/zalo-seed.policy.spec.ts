import { Test } from "@nestjs/testing"
import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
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

        const [chat] = subject.zaloSeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening()).conversations

        expect(chat).toMatchObject({
            profileId: "p-an",
            following: true,
            lastCustomerAt: "2026-01-15T02:00:00.000Z",
            messages: [{ from: "customer", at: "2026-01-15T02:00:00.000Z", seenAt: null }],
        })
    })

    it("survives JSON, has no connected app and only words that exist", async () => {
        const subject = await build()

        const state = subject.zaloSeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening())

        await expect(new Response(JSON.stringify(state)).json()).resolves.toEqual(state)
        expect([state.tokens, state.codes, state.templateMessages, state.uploads]).toEqual([null, [], [], []])
        expect([state.account.name, ...state.templates.flatMap((one) => [one.name, one.body])]).not.toContain("")
    })

    it("names in each template body exactly its parameters", async () => {
        const subject = await build()

        const { templates } = subject.zaloSeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening())

        for (const one of templates.filter((template) => template.status === "ENABLE"))
            expect([...one.body.matchAll(/<(\w+)>/g)].map((found) => found[1]).toSorted()).toEqual(
                one.params.map((param) => param.name).toSorted(),
            )
    })

    it("names the shop in the account and in each template, and gives another shop an account id of its own", async () => {
        const subject = await build()
        const { shop, part } = sampleOpening()
        const accounts = { ...shop.accounts, zalo: { ...shop.accounts.zalo, name: "Second" } }
        const content = { posts: [], conversations: [], transactions: [] }

        const state = subject.zaloSeed(new Date("2026-01-15T03:00:00.000Z"), {
            shop: { ...shop, id: "second", accounts },
            place: null,
            part,
            content,
        })

        expect(state.account.name).toBe("Second")
        expect(state.account.id).toMatch(/^4\d{18}$/)
        expect(state.account.id).not.toBe("4000000000000000001")
        expect(state.templates.map(({ body }) => body.includes("Second"))).toEqual([true, true, true])
        expect(state.conversations).toEqual([])
    })
})
