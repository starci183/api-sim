import { Test } from "@nestjs/testing"
import { apiEffect, NORMAL_MODE, spendMode, webhookEffect } from "./mode.policy"

const MODE_POLICY: unique symbol = Symbol("simulation.mode.policy")

/** The policy under test, resolved through a testing module. */
interface Subject {
    readonly apiEffect: typeof apiEffect
    readonly spendMode: typeof spendMode
    readonly webhookEffect: typeof webhookEffect
}

describe("the five modes", () => {
    let subject: Subject

    beforeEach(async () => {
        const moduleRef = await Test.createTestingModule({
            providers: [{ provide: MODE_POLICY, useValue: { apiEffect, spendMode, webhookEffect } }],
        }).compile()
        subject = moduleRef.get<Subject>(MODE_POLICY)
    })

    it("leaves API and webhook alone in normal mode", () => {
        expect(subject.apiEffect(NORMAL_MODE, "token")).toEqual({
            delayed: false,
            failBefore: false,
            failAfter: false,
            expired: false,
            used: false,
        })
        expect(subject.webhookEffect(NORMAL_MODE)).toEqual({ copies: 1, delayed: false, used: false })
    })

    it("sends a webhook twice in duplicate mode and does not touch the API", () => {
        const setting = { mode: "duplicate", errorKind: "before", remaining: 1 } as const

        expect(subject.webhookEffect(setting)).toEqual({ copies: 2, delayed: false, used: true })
        expect(subject.apiEffect(setting, "token").used).toBe(false)
    })

    it("delays both directions in slow mode", () => {
        const setting = { mode: "slow", errorKind: "before", remaining: null } as const

        expect(subject.apiEffect(setting, "open").delayed).toBe(true)
        expect(subject.webhookEffect(setting)).toEqual({ copies: 1, delayed: true, used: true })
    })

    it("tells an error before the work from an error after it", () => {
        const before = subject.apiEffect({ mode: "error", errorKind: "before", remaining: null }, "open")
        const after = subject.apiEffect({ mode: "error", errorKind: "after", remaining: null }, "open")

        expect([before.failBefore, before.failAfter]).toEqual([true, false])
        expect([after.failBefore, after.failAfter]).toEqual([false, true])
    })

    it("expires token routes only", () => {
        const setting = { mode: "expired", errorKind: "before", remaining: 2 } as const

        expect(subject.apiEffect(setting, "token").expired).toBe(true)
        expect(subject.apiEffect(setting, "open")).toMatchObject({ expired: false, used: false })
    })

    it("counts uses down to normal and keeps an uncounted mode", () => {
        const twice = { mode: "slow", errorKind: "before", remaining: 2 } as const
        const forever = { mode: "slow", errorKind: "before", remaining: null } as const

        expect(subject.spendMode(twice)).toEqual({ mode: "slow", errorKind: "before", remaining: 1 })
        expect(subject.spendMode(subject.spendMode(twice))).toEqual(NORMAL_MODE)
        expect(subject.spendMode(forever)).toEqual(forever)
    })
})
