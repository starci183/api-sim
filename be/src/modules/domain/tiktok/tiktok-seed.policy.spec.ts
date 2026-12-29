import { Test } from "@nestjs/testing"
import { sampleOpening } from "@tests/fixtures/builders/simulation.builder"
import { tiktokSeed } from "./tiktok-seed.policy"

const SUBJECT: unique symbol = Symbol("tiktok.seed.policy")

/** The functions under test. */
interface Subject {
    readonly tiktokSeed: typeof tiktokSeed
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { tiktokSeed } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the TikTok sample data", () => {
    it("survives JSON and has no connected app yet", async () => {
        const subject = await build()

        const state = subject.tiktokSeed(new Date("2026-01-15T03:00:00.000Z"), sampleOpening())

        await expect(new Response(JSON.stringify(state)).json()).resolves.toEqual(state)
        expect(state.accounts[0]).toMatchObject({ profileId: "p-an", openId: "-288b2b91001ff3d312ec8441646bf457" })
        expect([state.grants, state.publishes]).toEqual([[], []])
    })
})
