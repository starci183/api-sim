import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { GoogleState } from "./google.contracts"
import { googleSeed } from "./google-seed.policy"
import { notice, notify, resourceUri } from "./google-notice.policy"

const SUBJECT: unique symbol = Symbol("google.notice.policy")

/** The functions under test. */
interface Subject {
    readonly notice: typeof notice
    readonly notify: typeof notify
    readonly resourceUri: typeof resourceUri
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { notice, notify, resourceUri } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const NOW = "2026-01-15T03:00:00.000Z"

const contextOf = () => {
    const context = mock<SimulationContext<GoogleState>>({ state: googleSeed(new Date(NOW)) })
    context.now.mockReturnValue(new Date(NOW))
    context.emit.mockReturnValue("dlv_1")
    return context
}

const channelOf = (id: string, resource: string, expiresAt: string, token: string | null) => ({
    id,
    resourceId: `res-${id}`,
    resource,
    address: "http://127.0.0.1:9/hook",
    token,
    expiresAt,
    messageNumber: 0,
})

describe("the watch notices", () => {
    it("names a calendar and the changes list by their public addresses", async () => {
        const subject = await build()
        expect(subject.resourceUri("calendar:an@example.test")).toBe(
            "https://www.googleapis.com/calendar/v3/calendars/an%40example.test/events?alt=json",
        )
        expect(subject.resourceUri("changes:p-an")).toBe("https://www.googleapis.com/drive/v3/changes?alt=json")
    })

    it("sends the headers of a channel with the next message number and no body", async () => {
        const subject = await build()
        const context = contextOf()
        const channel = channelOf("c-1", "changes:p-an", "2026-01-15T04:00:00.000Z", "mine")

        subject.notice(context, channel, "sync")
        subject.notice(context, channel, "change")

        expect(context.emit.mock.calls[1]?.[0]).toEqual({
            type: "changes.change",
            payload: null,
            url: "http://127.0.0.1:9/hook",
            headers: {
                "x-goog-channel-id": "c-1",
                "x-goog-channel-token": "mine",
                "x-goog-channel-expiration": "Thu, 15 Jan 2026 04:00:00 GMT",
                "x-goog-resource-id": "res-c-1",
                "x-goog-resource-uri": "https://www.googleapis.com/drive/v3/changes?alt=json",
                "x-goog-resource-state": "change",
                "x-goog-message-number": "2",
            },
        })
    })

    it("tells only the living channels of the resource, and drops the expired ones", async () => {
        const subject = await build()
        const context = contextOf()
        context.state.channels = [
            channelOf("calendar", "calendar:an@example.test", "2026-01-15T03:00:00.001Z", null),
            channelOf("drive", "changes:p-an", "2026-01-16T00:00:00.000Z", null),
            channelOf("ended", "calendar:an@example.test", NOW, null),
        ]

        const delivered = subject.notify(context, "calendar:an@example.test")

        expect(delivered).toEqual(["dlv_1"])
        expect(context.state.channels.map((channel) => channel.id)).toEqual(["calendar", "drive"])
        expect(context.emit.mock.calls.map(([sent]) => [sent.type, sent.headers?.["x-goog-channel-token"]])).toEqual([
            ["calendar.exists", undefined],
        ])
    })

    it("counts no delivery when the engine queued none", async () => {
        const subject = await build()
        const context = contextOf()
        context.emit.mockReturnValue(null)
        context.state.channels = [channelOf("drive", "changes:p-an", "2026-01-16T00:00:00.000Z", null)]
        expect(subject.notify(context, "changes:p-an")).toEqual([])
    })
})
