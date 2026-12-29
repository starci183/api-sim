import { Test } from "@nestjs/testing"
import { logDraft } from "@tests/fixtures/builders/simulation.builder"
import { foldForSearch, isFailedLine, queryFlagOf, targetSearchOf } from "./log-filter.policy"
import type { SimulationLogEntry } from "./simulation-view.contracts"

const LOG_FILTER_POLICY: unique symbol = Symbol("simulation.log-filter.policy")

/** The policy under test, resolved through a testing module. */
interface Subject {
    readonly foldForSearch: typeof foldForSearch
    readonly isFailedLine: typeof isFailedLine
    readonly queryFlagOf: typeof queryFlagOf
    readonly targetSearchOf: typeof targetSearchOf
}

const lineOf = (over: Partial<SimulationLogEntry>): SimulationLogEntry => ({
    ...logDraft(),
    id: "line-1",
    sequence: 1,
    at: "2026-01-01T00:00:00.000Z",
    requestBody: "",
    responseBody: "",
    ...over,
})

const paramsOf = (value: string) => ({ value, key: "failed", obj: {}, type: 0, options: {} })

describe("the filters of the log", () => {
    let subject: Subject

    beforeEach(async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [
                { provide: LOG_FILTER_POLICY, useValue: { foldForSearch, isFailedLine, queryFlagOf, targetSearchOf } },
            ],
        }).compile()
        subject = moduleRef.get<Subject>(LOG_FILTER_POLICY)
    })

    it("folds case, accents and the barred d", () => {
        const barredD = String.fromCodePoint(0x110)

        expect(subject.foldForSearch(`${barredD}on-H${String.fromCodePoint(0xc0)}ng`)).toBe("don-hang")
    })

    it("calls failed a named failure, no answer and a status from 400", () => {
        expect(subject.isFailedLine(lineOf({ status: 399, failure: null }))).toBe(false)
        expect(subject.isFailedLine(lineOf({ status: 400, failure: null }))).toBe(true)
        expect(subject.isFailedLine(lineOf({ status: null, failure: null }))).toBe(true)
        expect(subject.isFailedLine(lineOf({ status: 200, failure: "timeout" }))).toBe(true)
    })

    it("looks for the trimmed words in the target, with no wildcard", () => {
        const line = lineOf({ target: "/a?x=50%_b", requestBody: "body" })

        expect(subject.targetSearchOf(" X=50%_ ")(line)).toBe(true)
        expect(subject.targetSearchOf("x=5_")(line)).toBe(false)
        expect(subject.targetSearchOf("body")(line)).toBe(false)
        expect(subject.targetSearchOf("  ")(line)).toBe(true)
    })

    it("reads true and false of an address and leaves anything else to be refused", () => {
        expect(subject.queryFlagOf(paramsOf("true"))).toBe(true)
        expect(subject.queryFlagOf(paramsOf("false"))).toBe(false)
        expect(subject.queryFlagOf(paramsOf("1"))).toBe("1")
    })
})
