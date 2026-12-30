import { Test } from "@nestjs/testing"
import { askExpedia, memberOf, textOf } from "@tests/fixtures/builders/expedia.builder"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
    type SimulationHarness,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { notificationRoots } from "./expedia-notification.policy"
import { expediaSignature } from "./expedia-webhook.policy"
import { EXPEDIA_VENDOR } from "./expedia-vendor.policy"

const SUBJECT: unique symbol = Symbol("expedia.notification.policy")
const EVENT = "ReservationNotificationEvent"

/** The input of a mutation. */
type GraphqlInput = Readonly<Record<string, unknown>>

const run = (
    sim: SimulationHarness,
    name: string,
    input: GraphqlInput,
    selection: string,
): ReturnType<SimulationHarness["call"]> =>
    askExpedia(
        sim,
        `mutation ($input: ${name[0]?.toUpperCase()}${name.slice(1)}Input!) { ${name}(input: $input) ${selection} }`,
        {
            input,
        },
    )

/** A callback configuration for the receiver of the harness, subscribed to the reservation event. */
const subscribed = async (sim: SimulationHarness) => {
    const made = await run(
        sim,
        "createNotificationCallbackConfig",
        { apiKey: "my-key", callbackUrl: `${sim.webhookUrl}/eg`, contactEmail: "a@example.test" },
        "{ secret callbackConfig { id } }",
    )
    const data = ["data", "createNotificationCallbackConfig"]
    const callbackConfigId = textOf(made.json, ...data, "callbackConfig", "id")
    await run(sim, "subscribeNotificationEventType", { callbackConfigId, eventType: EVENT }, "{ eventType }")
    return { callbackConfigId, secret: textOf(made.json, ...data, "secret") }
}

const build = async () => {
    const moduleRef = await Test.createTestingModule({ providers: simulationProviders(EXPEDIA_VENDOR) }).compile()
    return createSimulationHarness(moduleRef, EXPEDIA_VENDOR)
}

afterEach(stopSimulations)

describe("the notification operations", () => {
    it("holds the queries and mutations of the service", async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: SUBJECT, useFactory: () => notificationRoots }],
        }).compile()

        expect(moduleRef.get<typeof notificationRoots>(SUBJECT)).toEqual(expect.any(Function))
    })

    it("sends a subscribed event to its callback, signed with the callback's secret", async () => {
        const sim = await build()
        const { secret } = await subscribed(sim)

        await sim.act("book", { profileId: "p-an" })

        const [sent] = sim.received
        const timestamp = sent?.headers["x-eg-notification-timestamp"] ?? ""
        expect([sent?.path, sent?.headers["api-key"]]).toEqual(["/webhook/eg", "my-key"])
        expect(sent?.headers["x-eg-notification-signature-v2"]).toBe(
            expediaSignature(timestamp, sent?.body ?? "", [secret]),
        )
        expect(sim.received).toHaveLength(1)
    })

    it("waits for a callback as long as its requestTimeoutSeconds says, at the first try and after a change", async () => {
        const sim = await build()
        const { callbackConfigId } = await subscribed(sim)
        const wait = (requestTimeoutSeconds: number) =>
            run(
                sim,
                "updateNotificationCallbackConfig",
                { callbackConfigId, requestTimeoutSeconds },
                "{ callbackConfig { id } }",
            )

        await wait(3)
        await sim.act("book", { profileId: "p-an" })
        await wait(7)
        await sim.act("book", { profileId: "p-an" })

        expect(sim.received.map((sent) => sent.timeoutMs)).toEqual([3000, 7000])
    })

    it("signs with both secrets while the former one still lives, and manages the subscription", async () => {
        const sim = await build()
        const { callbackConfigId, secret } = await subscribed(sim)
        const refreshed = await run(
            sim,
            "refreshNotificationCallbackConfigSecret",
            { callbackConfigId, keepExistingSecretActive: true },
            "{ secret }",
        )
        const next = textOf(refreshed.json, "data", "refreshNotificationCallbackConfigSecret", "secret")

        await sim.act("book", { profileId: "p-an" })
        const [sent] = sim.received
        const timestamp = sent?.headers["x-eg-notification-timestamp"] ?? ""
        const profile = await askExpedia(
            sim,
            "{ notificationProfile { subscriptions { eventTypeSubscriptions { eventType } } } }",
        )
        await run(sim, "unsubscribeNotificationEventType", { eventType: EVENT }, "{ eventType }")
        await run(sim, "deleteNotificationCallbackConfig", { callbackConfigId }, "{ callbackConfigId }")

        expect(sent?.headers["x-eg-notification-signature-v2"]).toBe(
            expediaSignature(timestamp, sent?.body ?? "", [next, secret]),
        )
        expect(
            memberOf(profile.json, "data", "notificationProfile", "subscriptions", 0, "eventTypeSubscriptions"),
        ).toEqual([{ eventType: EVENT }])
    })
})

describe("trying and replaying notifications", () => {
    it("sends a test notification and says what the app answered", async () => {
        const sim = await build()
        await subscribed(sim)
        const input = { eventType: EVENT, payload: { property_id: "12345678" } }

        const answer = await run(sim, "sendTestNotification", input, "{ outcome httpStatusCode }")

        expect(memberOf(answer.json, "data", "sendTestNotification")).toEqual({
            outcome: "SUCCESS",
            httpStatusCode: 200,
        })
    })

    it("keeps what the app never took and replays it", async () => {
        const sim = await build()
        sim.reply(500)
        await sim.act("book", { profileId: "p-an" })
        for (let attempt = 0; attempt < 8; attempt += 1) await sim.forward(4_000_000)

        const listed = await askExpedia(
            sim,
            `{ undeliveredNotifications(filters: { eventType: "${EVENT}" }) { totalCount elements { error { code } } } }`,
        )
        sim.reply(200)
        const replayed = await run(sim, "replayUndeliveredNotifications", { eventType: EVENT }, "{ replayedCount }")

        const list = ["data", "undeliveredNotifications"]
        expect(memberOf(listed.json, ...list, "elements", 0, "error", "code")).toBe("HTTP_500")
        expect(memberOf(replayed.json, "data", "replayUndeliveredNotifications", "replayedCount")).toBe(1)
    })

    it("refuses an event it never sends and an unknown configuration", async () => {
        const sim = await build()
        const { callbackConfigId } = await subscribed(sim)

        const event = await run(
            sim,
            "subscribeNotificationEventType",
            { callbackConfigId, eventType: "Nope" },
            "{ eventType }",
        )
        const config = await run(
            sim,
            "updateNotificationCallbackConfig",
            { callbackConfigId: "nope" },
            "{ callbackConfig { id } }",
        )

        expect(memberOf(event.json, "errors", 0, "extensions", "code")).toBe("BAD_USER_INPUT")
        expect(memberOf(config.json, "errors", 0, "extensions", "code")).toBe("NOT_FOUND")
    })
})
