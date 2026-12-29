import { Test } from "@nestjs/testing"
import { instantOf, queryInstant, shownTime, storedTime } from "./google-time.policy"

const SUBJECT: unique symbol = Symbol("google.time.policy")

/** The functions under test. */
interface Subject {
    readonly instantOf: typeof instantOf
    readonly queryInstant: typeof queryInstant
    readonly storedTime: typeof storedTime
    readonly shownTime: typeof shownTime
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { instantOf, queryInstant, storedTime, shownTime } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the Google times", () => {
    it("reads a plain date as the midnight of the calendar's zone, and an instant as written", async () => {
        const subject = await build()
        expect(subject.instantOf("2026-01-16")).toBe(Date.parse("2026-01-15T17:00:00Z"))
        expect(subject.instantOf("2026-01-16T00:00:00Z")).toBe(Date.parse("2026-01-16T00:00:00Z"))
    })

    it("takes from a query only an RFC 3339 time with an offset that names a real moment", async () => {
        const subject = await build()
        expect(subject.queryInstant("2026-01-16T09:30:00.5+07:00")).toBe(Date.parse("2026-01-16T02:30:00.500Z"))
        expect(subject.queryInstant("2026-01-16T09:30:00")).toBeNull()
        expect(subject.queryInstant("2026-01-16")).toBeNull()
        expect(subject.queryInstant("2026-13-16T09:30:00Z")).toBeNull()
        expect(subject.queryInstant("2026-02-30T09:00:00Z")).toBeNull()
    })

    it("keeps a date as it is and an instant in UTC, reading a time without offset in the calendar's zone", async () => {
        const subject = await build()
        expect(subject.storedTime({ date: "2026-01-16", dateTime: "2026-01-20T00:00:00Z" })).toBe("2026-01-16")
        expect(subject.storedTime({ dateTime: "2026-01-16T09:30:00+09:00" })).toBe("2026-01-16T00:30:00.000Z")
        expect(subject.storedTime({ dateTime: "2026-01-16T09:30:00", timeZone: "Asia/Tokyo" })).toBe(
            "2026-01-16T02:30:00.000Z",
        )
    })

    it("answers null when no time is named or the text is none", async () => {
        const subject = await build()
        expect(subject.storedTime(undefined)).toBeNull()
        expect(subject.storedTime({ date: null, dateTime: null })).toBeNull()
        expect(subject.storedTime({ dateTime: "tomorrow" })).toBeNull()
        expect(subject.storedTime({ date: "2026-02-30" })).toBeNull()
        expect(subject.storedTime({ dateTime: "2026-02-30T09:00:00+07:00" })).toBeNull()
    })

    it("shows a whole day as a date, and an instant at the zone's offset with the calendar's zone", async () => {
        const subject = await build()
        expect(subject.shownTime("2026-01-16", "Asia/Ho_Chi_Minh")).toEqual({ date: "2026-01-16" })
        expect(subject.shownTime("2026-01-15T17:30:05.999Z", "Asia/Ho_Chi_Minh")).toEqual({
            dateTime: "2026-01-16T00:30:05+07:00",
            timeZone: "Asia/Ho_Chi_Minh",
        })
    })
})
