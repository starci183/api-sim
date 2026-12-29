import { Test } from "@nestjs/testing"
import type { ShopContent } from "@modules/platform/simulation-vendor"
import { contentAt, worldTime } from "./world-time.policy"

const SUBJECT: unique symbol = Symbol("simulation.world-time.policy")

/** What is under test. */
interface Subject {
    readonly contentAt: typeof contentAt
    readonly worldTime: typeof worldTime
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { contentAt, worldTime } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const NOW = new Date("2026-01-15T03:00:00.000Z")

describe("a time of a world file", () => {
    it.each([
        ["-2d3h15m", "2026-01-12T23:45:00.000Z"],
        ["-40m", "2026-01-15T02:20:00.000Z"],
        ["2026-01-10T08:00:00+07:00", "2026-01-10T01:00:00.000Z"],
        ["2026-01-10T08:00Z", "2026-01-10T08:00:00.000Z"],
    ])("reads %s as %s", async (at, instant) => {
        const { worldTime: read } = await build()

        expect(new Date(read(at, NOW) ?? 0).toISOString()).toBe(instant)
    })

    it.each(["", "-", "yesterday", "2026-01-10", "2026-01-10T08:00:00", "2026-13-40T08:00:00Z", "2d"])(
        "does not read %j",
        async (at) => {
            const { worldTime: read } = await build()

            expect(read(at, NOW)).toBeNull()
        },
    )
})

describe("what a file tells of a shop", () => {
    it("is put in order of time, and leaves out a person who is no longer there", async () => {
        const { contentAt: open } = await build()
        const comment = { personId: "p-an", text: "a", at: "-1h", replies: [] }
        const content: ShopContent = {
            posts: [
                { on: "facebook", text: "new", picture: "abc", likes: 0, at: "-1d", comments: [] },
                {
                    on: "facebook",
                    text: "old",
                    picture: null,
                    likes: 0,
                    at: "-2d",
                    comments: [comment, { ...comment, personId: "p-gone" }, { ...comment, personId: null }],
                },
            ],
            conversations: [
                { on: "zalo", personId: "p-gone", messages: [] },
                { on: "zalo", personId: "p-an", messages: [{ from: "shop", text: "x", picture: null, at: "-1d" }] },
            ],
            transactions: [],
            reviews: [
                { personId: "p-gone", name: "Gone", stars: 1, text: "", at: "-1d", reply: null },
                { personId: null, name: "", stars: 5, text: "", at: "-1d", reply: { text: "a", at: "-1h" } },
            ],
        }

        const opened = open(content, NOW, new Set(["p-an"]))

        expect(opened.posts.map(({ text, at }) => [text, at])).toEqual([
            ["old", "2026-01-13T03:00:00.000Z"],
            ["new", "2026-01-14T03:00:00.000Z"],
        ])
        expect(opened.posts.map(({ picture }) => picture)).toEqual([null, "/_sim/pictures/abc"])
        expect(opened.posts[0]?.comments.map(({ personId }) => personId)).toEqual(["p-an", null])
        expect(opened.reviews).toMatchObject([
            { personId: null, at: "2026-01-14T03:00:00.000Z", reply: { at: "2026-01-15T02:00:00.000Z" } },
        ])
        expect(opened.conversations.map(({ personId }) => personId)).toEqual(["p-an"])
    })
})
