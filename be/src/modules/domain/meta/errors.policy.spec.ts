import { Test } from "@nestjs/testing"
import {
    GRAPH_LIMITS,
    actionInput,
    badParameter,
    graphError,
    graphErrorResponse,
    graphServerError,
    missingObject,
    rateRefusal,
} from "./errors.policy"
import { MetaErrorCode } from "./errors/meta.error"

const cases: Array<[MetaErrorCode, number, number, number | undefined]> = [
    [MetaErrorCode.TokenExpired, 400, 190, 463],
    [MetaErrorCode.TokenInvalid, 400, 190, undefined],
    [MetaErrorCode.MissingObject, 400, 100, 33],
    [MetaErrorCode.Parameter, 400, 100, undefined],
    [MetaErrorCode.OutsideWindow, 400, 10, 2534022],
    [MetaErrorCode.Blocked, 400, 551, 1545041],
    [MetaErrorCode.Permission, 403, 200, undefined],
    [MetaErrorCode.AppRate, 400, 4, undefined],
    [MetaErrorCode.PageRate, 400, 32, undefined],
    [MetaErrorCode.CallRate, 400, 613, undefined],
    [MetaErrorCode.AlreadyReplied, 400, 10900, undefined],
    [MetaErrorCode.MediaNotReady, 400, 9007, 2207027],
    [MetaErrorCode.ActionInput, 400, 100, undefined],
]

const SUBJECT: unique symbol = Symbol("meta.errors.policy")
/** The functions under test. */
interface Subject {
    readonly GRAPH_LIMITS: typeof GRAPH_LIMITS
    readonly actionInput: typeof actionInput
    readonly badParameter: typeof badParameter
    readonly graphError: typeof graphError
    readonly graphErrorResponse: typeof graphErrorResponse
    readonly graphServerError: typeof graphServerError
    readonly missingObject: typeof missingObject
    readonly rateRefusal: typeof rateRefusal
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            {
                provide: SUBJECT,
                useFactory: () => ({
                    GRAPH_LIMITS,
                    actionInput,
                    badParameter,
                    graphError,
                    graphErrorResponse,
                    graphServerError,
                    missingObject,
                    rateRefusal,
                }),
            },
        ],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("Graph errors", () => {
    it.each(cases)("writes %s as Meta does", async (code, status, number, subcode) => {
        const policy = await build()
        const response = policy.graphErrorResponse(policy.graphError(code), "trace")
        expect(response.status).toBe(status)
        expect(response.json).toMatchObject({ error: { code: number, fbtrace_id: "trace" } })
        const json = JSON.stringify(response.json)
        if (subcode === undefined) expect(json).not.toContain("error_subcode")
        else expect(json).toContain(`"error_subcode":${subcode}`)
    })

    it("adds what was wrong to the sentence", async () => {
        const policy = await build()
        expect(JSON.stringify(policy.graphErrorResponse(policy.badParameter("No x."), "t").json)).toContain("No x.")
        expect(policy.missingObject("7").code).toBe(MetaErrorCode.MissingObject)
        expect(policy.actionInput("y").params).toEqual({ detail: "y" })
    })

    it("refuses over each limit and only then", async () => {
        const policy = await build()
        const within = {
            appCalls: policy.GRAPH_LIMITS.appCalls,
            pageCalls: policy.GRAPH_LIMITS.pageCalls,
            pageMessages: 0,
        }
        expect(policy.rateRefusal(within)).toBeNull()
        expect(policy.rateRefusal({ ...within, appCalls: within.appCalls + 1 })?.code).toBe(MetaErrorCode.AppRate)
        expect(policy.rateRefusal({ ...within, pageCalls: within.pageCalls + 1 })?.code).toBe(MetaErrorCode.PageRate)
        const messages = policy.GRAPH_LIMITS.pageMessages + 1
        expect(policy.rateRefusal({ ...within, pageMessages: messages })?.code).toBe(MetaErrorCode.CallRate)
    })

    it("answers a 500 as a transient error", async () => {
        const policy = await build()
        expect(policy.graphServerError()).toMatchObject({
            status: 500,
            json: { error: { code: 2, is_transient: true } },
        })
    })
})
