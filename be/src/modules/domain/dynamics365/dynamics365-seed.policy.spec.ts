import { Test } from "@nestjs/testing"
import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
import { dynamicsSeed, dynamicsDress, fixedGuid } from "./dynamics365-seed.policy"

const SUBJECT: unique symbol = Symbol("dynamics365.seed.policy")

/** What the testing module hands out. */
interface Subject {
    readonly dynamicsSeed: typeof dynamicsSeed
    readonly dynamicsDress: typeof dynamicsDress
    readonly fixedGuid: typeof fixedGuid
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { dynamicsSeed, dynamicsDress, fixedGuid } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the Dynamics 365 sample data", () => {
    it("holds two records of each table, and none for an empty shop", async () => {
        const subject = await build()
        const opening = sampleOpening()
        const now = new Date("2026-01-15T03:00:00.000Z")

        const full = subject.dynamicsSeed(now, opening)
        const empty = subject.dynamicsSeed(now, {
            ...opening,
            content: { posts: [], conversations: [], transactions: [] },
        })

        expect(Object.values(full.tables).map((rows) => rows.length)).toEqual([2, 2, 2, 2])
        expect(Object.values(empty.tables).map((rows) => rows.length)).toEqual([0, 0, 0, 0])
    })

    it("names the organisation after the shop and keeps its ids", async () => {
        const subject = await build()
        const opening = sampleOpening()
        const state = subject.dynamicsSeed(new Date("2026-01-15T03:00:00.000Z"), opening)

        subject.dynamicsDress(state, { ...opening.shop, name: "Cloud Shop" }, null)

        expect(state.organizationName).toBe("Cloud Shop")

        const place = {
            ...opening.shop.accounts.google,
            name: "Cloud Co",
            logo: "p1",
            fields: { organization: "cloudco" },
        }
        subject.dynamicsDress(state, opening.shop, place)

        expect([state.organizationName, state.environment, state.logo]).toEqual(["Cloud Co", "cloudco", "p1"])
        expect(subject.fixedGuid("s1", "a")).toBe(subject.fixedGuid("s1", "a"))
    })
})
