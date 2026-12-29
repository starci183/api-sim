import { Test } from "@nestjs/testing"
import { tiktokSeed } from "./tiktok-seed.policy"
import { tiktokId, publicVideos } from "./tiktok-account.policy"

const SUBJECT: unique symbol = Symbol("tiktok.account.policy")

/** The functions under test. */
interface Subject {
    readonly tiktokId: typeof tiktokId
    readonly publicVideos: typeof publicVideos
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { tiktokId, publicVideos } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("TikTok accounts", () => {
    it("gives a profile the same id every time and shows public videos newest first", async () => {
        const subject = await build()
        const state = tiktokSeed(new Date("2026-01-15T03:00:00.000Z"))

        expect(subject.tiktokId("open", "p-an")).toBe(subject.tiktokId("open", "p-an"))
        expect(subject.tiktokId("open", "p-an")).not.toBe(subject.tiktokId("union", "p-an"))
        expect(subject.publicVideos(state, "p-an").map((video) => video.id)).toEqual([
            "7000000000000003",
            "7000000000000001",
        ])
    })
})
