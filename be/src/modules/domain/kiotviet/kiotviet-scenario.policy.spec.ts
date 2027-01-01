import { Test } from "@nestjs/testing"
import { stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import { member } from "@tests/fixtures/builders/kiotviet.builder"
import { openStory, storyProviders, type StoryStage } from "@tests/fixtures/builders/story.builder"
import { KIOTVIET_SCENARIOS } from "./kiotviet-scenario.templates"
import { KIOTVIET_VENDOR } from "./kiotviet-vendor.policy"

const SUBJECT: unique symbol = Symbol("kiotviet.scenario.policy")

const TYPES = ["order.update", "invoice.update", "stock.update", "customer.update"]

/** The stories, resolved through a testing module, on a stage with KiotViet alone. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => KIOTVIET_VENDOR },
            ...storyProviders([KIOTVIET_VENDOR], [KIOTVIET_SCENARIOS]),
        ],
    }).compile()
    return openStory(moduleRef, [moduleRef.get<typeof KIOTVIET_VENDOR>(SUBJECT)])
}

/** Registers an address for every kind of event the stories send, the way an app does. */
const register = async (story: StoryStage): Promise<void> => {
    const store = story.at("kiotviet")
    const { clientId = "", clientSecret = "" } = store?.settings.values ?? {}
    const retailer = String(member(member(store?.state, "front"), "retailer"))
    const token = await store?.call("POST", "/connect/token", {
        form: {
            scopes: "PublicApi.Access",
            grant_type: "client_credentials",
            client_id: clientId,
            client_secret: clientSecret,
        },
    })
    const headers = { authorization: `Bearer ${String(Reflect.get(Object(token?.json), "access_token"))}`, retailer }
    await Promise.all(
        TYPES.map(async (type) => {
            await store?.call("POST", "/webhooks", {
                headers,
                json: { Webhook: { Type: type, Url: "http://127.0.0.1:9/hook", isActive: true } },
            })
        }),
    )
}

/** The event each notice is of, without the number of the store. */
const events = async (story: StoryStage): Promise<Array<string>> =>
    (await story.heard()).map((body) => {
        const first: unknown = Reflect.get(Object(body.Notifications), 0)
        return String(Reflect.get(Object(first), "Action")).replace(/\.\d+$/, "")
    })

const told = [
    [
        "kiotviet-order",
        ["order.update", "stock.update", "order.update", "invoice.update", "stock.update", "customer.update"],
    ],
    ["kiotviet-low-stock", ["invoice.update", "stock.update", "stock.update"]],
    ["kiotviet-cancelled", ["invoice.update", "stock.update", "invoice.update", "stock.update"]],
    ["kiotviet-customer", ["customer.update", "customer.update"]],
] as const

afterEach(stopSimulations)

describe("the stories at KiotViet", () => {
    it.each(told)("%s: an app that registered gets the events in order", async (id, expected) => {
        const story = await build()
        await register(story)

        const run = await story.play(id)

        await expect(events(story)).resolves.toEqual(expected)
        expect([run.stage, ...run.steps.map(({ stage }) => stage)]).toEqual([
            "finished",
            ...run.steps.map(() => "done"),
        ])
        await story.close()
    })

    it.each(told)("%s: with no registration it plays to its end and says that no app is there", async (id) => {
        const story = await build()
        await story.disconnect()

        const run = await story.play(id)

        await expect(story.heard()).resolves.toEqual([])
        expect(run.stage).toBe("finished")
        expect(new Set(run.steps.map(({ stage }) => stage))).toEqual(new Set(["done", "unconnected"]))
        await story.close()
    })

    it.each(told)("%s: an app that answers 500 is said to have failed, and the story goes on", async (id) => {
        const story = await build()
        await register(story)
        story.breakApp()

        const run = await story.play(id)

        expect(run.stage).toBe("finished")
        expect(new Set(run.steps.filter(({ stage }) => stage === "missed").map(({ reason }) => reason))).toEqual(
            new Set(["app-error"]),
        )
        await story.close()
    })
})
