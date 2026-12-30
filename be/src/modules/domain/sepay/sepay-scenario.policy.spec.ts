import { Test } from "@nestjs/testing"
import { stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import { openStory, storyProviders, type StoryStage } from "@tests/fixtures/builders/story.builder"
import { SEPAY_SCENARIOS } from "./sepay-scenario.templates"
import { SEPAY_VENDOR } from "./sepay-vendor.policy"

const SUBJECT: unique symbol = Symbol("sepay.scenario.policy")

/** The stories, resolved through a testing module, on a stage with SePay alone. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => SEPAY_VENDOR },
            ...storyProviders([SEPAY_VENDOR], [SEPAY_SCENARIOS]),
        ],
    }).compile()
    return openStory(moduleRef, [moduleRef.get<typeof SEPAY_VENDOR>(SUBJECT)])
}

/** What an app reads of each notice: the code it matches an order by, and the amount. */
const notices = async (story: StoryStage): Promise<Array<string>> =>
    (await story.heard()).map(({ code, transferAmount }) => `${String(code)} ${String(transferAmount)}`)

const told = [
    ["sepay-paid", ["DH1042 350000"]],
    ["sepay-short", ["DH1043 300000", "DH1043 50000"]],
    ["sepay-twice", ["DH1044 350000", "DH1044 350000"]],
    ["sepay-no-code", ["null 350000"]],
] as const

afterEach(stopSimulations)

describe("the stories at SePay", () => {
    it.each(told)("%s: an app that takes the notices gets them in the order of the transfers", async (id, expected) => {
        const story = await build()

        const run = await story.play(id)

        await expect(notices(story)).resolves.toEqual(expected)
        const amounts = run.steps.flatMap(({ payment }) => (payment === null ? [] : [String(payment.amount)]))
        expect(amounts).toEqual(expected.map((notice) => notice.split(" ")[1]))
        expect([run.stage, ...run.steps.map(({ stage }) => stage)]).toEqual([
            "finished",
            ...run.steps.map(() => "done"),
        ])
        await story.close()
    })

    it.each(told)("%s: without an app it plays to its end and says that none is there", async (id) => {
        const story = await build()
        await story.disconnect()

        const run = await story.play(id)

        await expect(story.heard()).resolves.toEqual([])
        expect(run.stage).toBe("finished")
        expect(new Set(run.steps.map(({ stage }) => stage))).toEqual(new Set(["done", "unconnected"]))
        await story.close()
    })

    it.each(told)("%s: an app that answers 500 is said to have failed, and the story goes on", async (id, expected) => {
        const story = await build()
        story.breakApp()

        const run = await story.play(id)

        await expect(notices(story)).resolves.toEqual(expected)
        expect(run.stage).toBe("finished")
        expect(
            run.steps.filter(({ stage }) => stage === "missed").map(({ reason, status }) => [reason, status]),
        ).toEqual(expected.map(() => ["app-error", 500]))
        await story.close()
    })
})

describe("the stories at SePay that turn on what the app does", () => {
    it("tells two equal transfers apart by the id of each", async () => {
        const story = await build()

        await story.play("sepay-twice")

        const ids = (await story.heard()).map(({ id }) => id)
        expect(new Set(ids).size).toBe(2)
        await story.close()
    })

    it("sends the notice again until the app is mended, then puts the settings back", async () => {
        const story = await build()
        story.breakApp()
        const seen: Array<string | undefined> = []

        const run = await story.play("sepay-resent", {}, ({ steps }) => {
            seen.push(story.at("sepay")?.settings.values.retryOnServerError)
            if (steps[3]?.stage === "running") story.mendApp()
        })

        expect(run.steps.map(({ stage, status }) => [stage, status])).toEqual([
            ["done", null],
            ["done", null],
            ["done", 500],
            ["done", null],
            ["done", 200],
        ])
        const sent = await notices(story)
        expect(new Set(sent)).toEqual(new Set(["DH1045 350000"]))
        expect(sent.length).toBeGreaterThan(1)
        expect(new Set(seen)).toEqual(new Set(["true"]))
        expect(story.at("sepay")?.settings.values.retryOnServerError).toBe("false")
        await story.close()
    })

    it("says that there was no failure to see when the app never broke", async () => {
        const story = await build()

        const run = await story.play("sepay-resent")

        expect(run.steps.map(({ stage, reason }) => reason ?? stage)).toEqual([
            "done",
            "done",
            "no-failure",
            "done",
            "no-failure",
        ])
        await story.close()
    })
})

describe("the story of a notice the app missed", () => {
    it("is done when the app reads the transfer from API v2", async () => {
        const story = await build()
        story.breakApp()
        const pending: Array<Promise<unknown>> = []

        const run = await story.play("sepay-reread", {}, ({ steps }) => {
            const sepay = story.at("sepay")
            if (pending.length > 0 || steps[4]?.stage !== "running" || !sepay) return
            const token = sepay.settings.values.apiToken ?? ""
            pending.push(sepay.call("GET", "/v2/transactions", { headers: { authorization: `Bearer ${token}` } }))
        })
        await Promise.all(pending)

        expect(run.steps.map(({ stage }) => stage)).toEqual(["done", "done", "done", "done", "done"])
        await story.close()
    })

    it("says that nobody read when the app does not", async () => {
        const story = await build()
        story.breakApp()

        const run = await story.play("sepay-reread")

        expect(run.steps.map(({ stage }) => stage)).toEqual(["done", "done", "done", "done", "missed"])
        await story.close()
    })
})
