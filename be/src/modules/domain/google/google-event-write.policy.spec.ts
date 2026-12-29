import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import type { SimulationContext } from "@modules/platform/simulation-vendor"
import type { GoogleState } from "./google.contracts"
import { googleSeed } from "./google-seed.policy"
import { blankEvent, merged, timeFault } from "./google-event-write.policy"

const SUBJECT: unique symbol = Symbol("google.event.write.policy")

/** The functions under test. */
interface Subject {
    readonly blankEvent: typeof blankEvent
    readonly merged: typeof merged
    readonly timeFault: typeof timeFault
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { blankEvent, merged, timeFault } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const NOW = "2026-01-15T03:00:00.000Z"

/** A context at a fixed time whose random text is fixed. */
const contextOf = () => {
    const context = mock<SimulationContext<GoogleState>>({ state: googleSeed(new Date(NOW)) })
    context.now.mockReturnValue(new Date(NOW))
    context.randomHex.mockReturnValue("f00d")
    return context
}

describe("the writing of an event", () => {
    it("makes an empty event at the clock, with a random id unless one is given", async () => {
        const subject = await build()
        const context = contextOf()

        expect(subject.blankEvent(context)).toEqual({
            id: "f00d",
            summary: "",
            description: "",
            location: "",
            start: "",
            end: "",
            attendees: [],
            status: "confirmed",
            created: NOW,
            updated: NOW,
            lastActor: "app",
        })
        expect(subject.blankEvent(context, "chosen1").id).toBe("chosen1")
        expect(context.randomHex.mock.calls).toEqual([[26]])
    })

    it("replaces a given field, clears a null one and keeps a missing one", async () => {
        const subject = await build()
        const before = {
            ...subject.blankEvent(contextOf()),
            summary: "Old",
            description: "Keep",
            location: "Room",
            attendees: ["a@example.test"],
            start: "2026-02-01",
        }

        const next = subject.merged(before, {
            summary: "New",
            location: null,
            attendees: null,
            end: { dateTime: "2026-02-01T10:00:00+07:00" },
            status: "tentative",
        })

        expect(next).toMatchObject({
            summary: "New",
            description: "Keep",
            location: "",
            attendees: [],
            start: "2026-02-01",
            end: "2026-02-01T03:00:00.000Z",
            status: "tentative",
        })
        expect(subject.merged(before, { attendees: [{ email: "b@example.test" }] }).attendees).toEqual([
            "b@example.test",
        ])
        expect(subject.merged(before, { start: {} }).start).toBe("")
    })

    it("refuses a missing time, an end before the start and a date paired with an instant", async () => {
        const subject = await build()
        const at = (start: string, end: string) => subject.timeFault({ ...subject.blankEvent(contextOf()), start, end })
        const nine = "2026-02-01T02:00:00.000Z"

        expect(at("", nine)).toEqual(["required", "Missing start time."])
        expect(at(nine, "")).toEqual(["required", "Missing end time."])
        expect(at(nine, "2026-02-01T01:00:00.000Z")).toEqual(["timeRangeEmpty", "The specified time range is empty."])
        expect(at("2026-02-01", nine)).toEqual(["invalid", "Invalid start time."])
        expect(at(nine, "2026-02-02")).toEqual(["invalid", "Invalid start time."])
        expect([at(nine, nine), at("2026-02-01", "2026-02-02")]).toEqual([null, null])
    })
})
