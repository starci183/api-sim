import { Test } from "@nestjs/testing"
import { stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import { googleSignedIn } from "@tests/fixtures/builders/google.builder"
import {
    openStory,
    storyProviders,
    type HeardBody,
    type StoryPlace,
    type StoryStage,
} from "@tests/fixtures/builders/story.builder"
import { valueAt } from "@tests/fixtures/builders/telegram.builder"
import { META_VENDOR } from "@modules/domain/meta"
import { SEPAY_VENDOR } from "@modules/domain/sepay"
import { ZALO_VENDOR } from "@modules/domain/zalo"
import { eachInOrder } from "@modules/platform/primitives"
import { CROSS_VENDOR_SCENARIOS } from "./cross-vendor-scenario.templates"

const SUBJECT: unique symbol = Symbol("cross.vendor.scenario.policy")
const PAGE = "100900000000001"
const HEADERS = { authorization: "Bearer ya29.an" }
/** What the app of the specs writes when a customer orders: its own code and its own total. */
const BILL = "SO9001: 1 shirt 360.000, delivery 30.000, total 390.000"

/** The stories over the four vendors they reach, with a consent at Google, a token at Zalo and a followed Page. */
const build = async () => {
    const google = googleSignedIn(["https://www.googleapis.com/auth/business.manage"])
    const vendors = [ZALO_VENDOR, META_VENDOR, SEPAY_VENDOR, google]
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => vendors },
            ...storyProviders(vendors, [CROSS_VENDOR_SCENARIOS]),
        ],
    }).compile()
    const story = await openStory(moduleRef, moduleRef.get<typeof vendors>(SUBJECT))
    Object.assign(Object(story.at("zalo")?.state), {
        tokens: {
            accessToken: "access-a",
            accessExpiresAt: "2026-03-01T00:00:00.000Z",
            accessValid: true,
            renewalToken: "renewal-a",
            refreshExpiresAt: "2026-04-15T03:00:00.000Z",
        },
    })
    const meta = story.at("meta")
    await meta?.call("POST", `/${PAGE}/subscribed_apps`, {
        json: { access_token: meta.settings.values.pageToken, subscribed_fields: "messages,feed" },
    })
    return story
}

/** Writes to a customer where they wrote from. */
type Write = (text: string) => Promise<unknown>

const onZalo =
    (at: StoryPlace, user_id: unknown): Write =>
    (text) =>
        Promise.resolve(
            at("zalo")?.call("POST", "/v3.0/oa/message/cs", {
                headers: { access_token: "access-a" },
                json: { recipient: { user_id }, message: { text } },
            }),
        )

const onMeta =
    (at: StoryPlace, recipient: object): Write =>
    (text) =>
        Promise.resolve(
            at("meta")?.call("POST", "/me/messages", {
                json: { access_token: at("meta")?.settings.values.pageToken, recipient, message: { text } },
            }),
        )

/** Who wrote, and their words; null for a webhook that is no word of a customer. */
const wordsOf = (body: HeardBody, at: StoryPlace) => {
    if (body.event_name === "user_send_text")
        return { text: valueAt(body, "message", "text"), write: onZalo(at, valueAt(body, "sender", "id")) }
    const comment = valueAt(body, "entry", 0, "changes", 0, "value")
    if (valueAt(comment, "verb") === "add")
        return {
            text: valueAt(comment, "message"),
            write: onMeta(at, { comment_id: valueAt(comment, "comment_id") }),
        }
    const message = valueAt(body, "entry", 0, "messaging", 0)
    const text = valueAt(message, "message", "text")
    if (text === undefined || valueAt(message, "message", "is_echo") === true) return null
    return { text, write: onMeta(at, { id: valueAt(message, "sender", "id") }) }
}

/** One app behind all four: a question gets a price, an order its bill, a transfer a thank-you to who ordered last. */
const appOf = () => {
    let customer: Write | undefined
    return async (body: HeardBody, at: StoryPlace): Promise<void> => {
        if (body.transferType === "in") {
            await customer?.("Paid, thank you")
            return
        }
        const words = wordsOf(body, at)
        if (words === null) return
        const isQuestion = String(words.text).endsWith("?")
        if (!isQuestion) customer = words.write
        await words.write(isQuestion ? "350.000" : BILL)
    }
}

/** Reads the reviews as an app does on its own schedule, and replies to those without a reply. */
const replyToReviews = async (story: StoryStage): Promise<void> => {
    const google = story.at("google")
    const { json: accounts } = (await google?.call("GET", "/v1/accounts", { headers: HEADERS })) ?? {}
    const reviews = `/v4/${String(valueAt(accounts, "accounts", 0, "name"))}/locations/10000000000000000001/reviews`
    const { json } = (await google?.call("GET", reviews, { headers: HEADERS })) ?? {}
    const review = valueAt(json, "reviews", 0)
    if (valueAt(review, "reviewReply") === undefined)
        await google?.call("PUT", `${reviews}/${String(valueAt(review, "reviewId"))}/reply`, {
            headers: HEADERS,
            json: { comment: "Thanks" },
        })
}

const STORIES = ["across-zalo-order", "across-facebook-order"]

afterEach(stopSimulations)

describe("the stories over several vendors", () => {
    it.each(STORIES)("%s: the customer pays what the app itself asked, with its own code", async (id) => {
        const story = await build()
        story.connect(appOf())

        const run = await story.play(id, {}, async ({ steps }) => {
            if (steps.at(-1)?.stage === "running") await replyToReviews(story)
        })

        const paid = (await story.heard()).filter(({ transferType }) => transferType === "in")
        expect(paid.map(({ transferAmount, content }) => [transferAmount, content])).toEqual([[390_000, "SO9001"]])
        expect(run.steps.flatMap(({ payment }) => payment ?? [])).toEqual([{ amount: 390_000, content: "SO9001" }])
        expect(run.steps.filter(({ stage }) => stage !== "done")).toEqual([])
        await story.close()
    })

    it.each(STORIES)("%s: an app that answers 500 everywhere is waited for no longer than it is worth", async (id) => {
        const story = await build()
        story.connect(appOf())
        story.breakApp()
        const began = story.at("sepay")?.clock.now().getTime() ?? 0

        const run = await story.play(id)

        const missed = run.steps.filter(({ stage }) => stage === "missed").map(({ reason }) => reason)
        expect(missed).toEqual([
            "app-error",
            "no-answer",
            "app-error",
            "no-answer",
            "app-error",
            "no-answer",
            "no-answer",
        ])
        // The review alone, which no webhook tells of, takes its two minutes.
        expect((story.at("sepay")?.clock.now().getTime() ?? 0) - began).toBeLessThan(150_000)
        await story.close()
    })

    it("without an app the samples carry the story, and the transfer follows the sample order", async () => {
        const story = await build()
        await story.disconnect()

        const stages: Array<string> = []
        await eachInOrder(STORIES, async (id) => {
            stages.push((await story.play(id)).stage)
        })

        const kept = valueAt(story.at("sepay")?.state, "transactions")
        const latest = Array.isArray(kept) ? kept.slice(0, 2) : []
        expect(stages).toEqual(["finished", "finished"])
        expect(latest.map((one) => [valueAt(one, "amountIn"), valueAt(one, "content")])).toEqual([
            [480_000, "DH1047"],
            [350_000, "DH1046"],
        ])
        await story.close()
    })
})
