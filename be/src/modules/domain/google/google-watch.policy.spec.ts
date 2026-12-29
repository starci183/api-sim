import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import type { SimulationContext, SimulationRequest } from "@modules/platform/simulation-vendor"
import type { GoogleState } from "./google.contracts"
import { googleSeed } from "./google-seed.policy"
import { stopChannel, watch } from "./google-watch.policy"

const SUBJECT: unique symbol = Symbol("google.watch.policy")

/** The functions under test. */
interface Subject {
    readonly stopChannel: typeof stopChannel
    readonly watch: typeof watch
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { stopChannel, watch } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const NOW = "2026-01-15T03:00:00.000Z"
const DAY = 24 * 60 * 60 * 1000
const ADDRESS = "http://127.0.0.1:9/hook"

const rawOf = (body: object) => mock<SimulationRequest>({ rawBody: Buffer.from(JSON.stringify(body)) })

const bodyOf = (extra: object) => rawOf({ type: "web_hook", address: ADDRESS, ...extra })

const contextOf = () => {
    const context = mock<SimulationContext<GoogleState>>({ state: googleSeed(new Date(NOW)) })
    context.now.mockReturnValue(new Date(NOW))
    return context
}

describe("the watch channels", () => {
    it("opens a channel a week long on a calendar, an hour on the changes, and sends sync", async () => {
        const subject = await build()
        const context = contextOf()

        const calendar = subject.watch(bodyOf({ id: "c", token: "mine" }), context, "calendar:an@example.test")
        const drive = subject.watch(bodyOf({ id: "d" }), context, "changes:p-an")

        const resourceId = context.state.channels[0]?.resourceId
        expect(resourceId).toMatch(/^[\w-]{27}$/)
        expect(calendar).toEqual({
            status: 200,
            json: {
                kind: "api#channel",
                id: "c",
                resourceId,
                resourceUri: "https://www.googleapis.com/calendar/v3/calendars/an%40example.test/events?alt=json",
                token: "mine",
                expiration: String(Date.parse("2026-01-22T03:00:00.000Z")),
            },
        })
        expect(drive.json).toMatchObject({ expiration: String(Date.parse("2026-01-15T04:00:00.000Z")) })
        expect(context.state.channels.map((channel) => [channel.id, channel.messageNumber])).toEqual([
            ["c", 1],
            ["d", 1],
        ])
        expect(context.emit.mock.calls.map(([sent]) => sent.type)).toEqual(["calendar.sync", "changes.sync"])
    })

    it("takes the lifetime asked by ttl or expiration, a week at most", async () => {
        const subject = await build()
        const context = contextOf()
        const end = (id: string, extra: Record<string, unknown>) =>
            subject.watch(bodyOf({ id, ...extra }), context, "changes:p-an").json
        const now = Date.parse(NOW)

        expect(end("ttl", { params: { ttl: "60" } })).toMatchObject({ expiration: String(now + 60_000) })
        expect(end("at", { expiration: String(now + 5000) })).toMatchObject({ expiration: String(now + 5000) })
        expect(end("far", { expiration: now + 30 * DAY })).toMatchObject({ expiration: String(now + 7 * DAY) })
    })

    it("refuses a channel that would be over at once", async () => {
        const subject = await build()
        const context = contextOf()
        const over = [{ params: { ttl: "0" } }, { expiration: Date.parse(NOW) }, { expiration: "1" }]

        const answers = over.map((extra) => subject.watch(bodyOf({ id: "c", ...extra }), context, "changes:p-an"))

        expect(answers.map((answer) => answer.status)).toEqual([400, 400, 400])
        expect([context.state.channels, context.emit.mock.calls]).toEqual([[], []])
    })

    it("refuses a bad body and a channel id still open, but frees an expired one", async () => {
        const subject = await build()
        const context = contextOf()
        subject.watch(bodyOf({ id: "c", params: { ttl: "60" } }), context, "changes:p-an")

        const taken = subject.watch(bodyOf({ id: "c" }), context, "changes:p-an")
        const bad = [
            {},
            { id: "" },
            { id: "x".repeat(65) },
            { id: "x", type: "email" },
            { id: "x", address: "ftp://127.0.0.1/hook" },
            { id: "x", params: { ttl: "soon" } },
        ].map((over) => subject.watch(rawOf({ type: "web_hook", address: ADDRESS, ...over }), context, "changes:p-an"))
        context.now.mockReturnValue(new Date("2026-01-15T03:01:00.000Z"))
        const again = subject.watch(bodyOf({ id: "c" }), context, "changes:p-an")

        expect(taken.json).toMatchObject({ error: { errors: [{ reason: "channelIdNotUnique" }] } })
        expect(bad.map((answer) => answer.status)).toEqual([400, 400, 400, 400, 400, 400])
        expect(again.status).toBe(200)
        expect(context.state.channels).toHaveLength(1)
    })
})

describe("stopping a channel", () => {
    it("stops a channel only when both its id and its resource id match", async () => {
        const subject = await build()
        const context = contextOf()
        subject.watch(bodyOf({ id: "c" }), context, "changes:p-an")
        const resourceId = context.state.channels[0]?.resourceId

        const wrong = [{ id: "c", resourceId: "other" }, { id: "other", resourceId }, { id: "c" }, {}].map((body) =>
            subject.stopChannel(rawOf(body), context),
        )
        const stopped = subject.stopChannel(rawOf({ id: "c", resourceId }), context)

        expect(wrong.map((answer) => answer.status)).toEqual([404, 404, 400, 400])
        expect(stopped).toEqual({ status: 204 })
        expect(context.state.channels).toEqual([])
    })
})
