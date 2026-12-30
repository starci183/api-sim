import { Test } from "@nestjs/testing"
import { EXPEDIA_GRAPHQL, expediaBearer, memberOf } from "@tests/fixtures/builders/expedia.builder"
import { stopSimulations } from "@tests/fixtures/builders/simulation-harness.builder"
import { openStory, storyProviders, type StoryApp } from "@tests/fixtures/builders/story.builder"
import { isRecord } from "@modules/platform/primitives"
import { EXPEDIA_SCENARIOS } from "./expedia-scenario.templates"
import { EXPEDIA_VENDOR } from "./expedia-vendor.policy"

const SUBJECT: unique symbol = Symbol("expedia.scenario.policy")

/** The stories, resolved through a testing module, on a stage with Expedia alone. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useFactory: () => EXPEDIA_VENDOR },
            ...storyProviders([EXPEDIA_VENDOR], [EXPEDIA_SCENARIOS]),
        ],
    }).compile()
    return openStory(moduleRef, [moduleRef.get<typeof EXPEDIA_VENDOR>(SUBJECT)])
}

const CONFIRM = `mutation ($input: ConfirmReservationNotificationInput!) {
    confirmReservationNotification(input: $input) { reservation { id } }
}`

/** The smallest app there is: it confirms what it is told of and answers a traveler's message with one line. */
const answering: StoryApp = async ({ event_name: eventName, payload }, at) => {
    const expedia = at("expedia")
    if (!expedia || !isRecord(payload)) return
    const headers = await expediaBearer(expedia)
    const ask = (query: string, variables: Record<string, unknown>) =>
        expedia.call("POST", EXPEDIA_GRAPHQL, { headers, json: { query, variables } })
    if (eventName === "ReservationNotificationEvent" && payload.action_type === "BOOKED")
        await ask(CONFIRM, {
            input: {
                propertyId: payload.property_id,
                reservationId: payload.reservation_id,
                actionType: payload.action_type,
                confirmationToken: payload.confirmation_token,
                confirmationCode: "H-1",
            },
        })
    if (eventName !== "MessageReceived" || payload.from_role !== "TRAVELER") return
    const message = await ask(`query ($id: ID!) { message(id: $id) { type messageThread { id } } }`, {
        id: payload.message_id,
    })
    const messageThreadId = memberOf(message.json, "data", "message", "messageThread", "id")
    if (memberOf(message.json, "data", "message", "type") === "FREE_TEXT")
        await ask(`mutation ($input: SendMessageInput!) { sendMessage(input: $input) { messageId } }`, {
            input: { messageThreadId, body: "Hello" },
        })
}

const told = ["expedia-late-arrival", "expedia-new-booking", "expedia-cancel"] as const

afterEach(stopSimulations)

describe("the stories at Expedia", () => {
    it.each(told)("%s: an app that answers gets every step done", async (id) => {
        const story = await build()
        story.connect(answering)

        const run = await story.play(id)

        expect([run.stage, ...run.steps.map(({ stage }) => stage)]).toEqual([
            "finished",
            ...run.steps.map(() => "done"),
        ])
        await story.close()
    })

    it.each(told)("%s: without an app it plays to its end and nothing is missed", async (id) => {
        const story = await build()
        await story.disconnect()

        const run = await story.play(id)

        await expect(story.heard()).resolves.toEqual([])
        expect(run.stage).toBe("finished")
        await story.close()
    })

    it.each(told)("%s: an app that answers 500 is said to have failed, and the story goes on", async (id) => {
        const story = await build()
        story.breakApp()

        const run = await story.play(id)

        expect(run.stage).toBe("finished")
        expect(run.steps.filter(({ reason }) => reason === "app-error").length).toBeGreaterThan(0)
        await story.close()
    })
})
