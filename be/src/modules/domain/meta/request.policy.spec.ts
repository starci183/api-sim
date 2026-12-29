import { Test } from "@nestjs/testing"
import {
    jsonOf,
    objectOf,
    paramsOf,
    presentedToken,
    requiredText,
    segmentsOf,
    structured,
    textOf,
} from "./request.policy"

const request = (body: string, type: string, query = "", headers: Record<string, string> = {}) => ({
    method: "POST",
    path: "/",
    params: {},
    query: new URLSearchParams(query),
    headers: { "content-type": type, ...headers },
    rawBody: Buffer.from(body),
})

const SUBJECT: unique symbol = Symbol("meta.request.policy")
/** The functions under test. */
interface Subject {
    readonly jsonOf: typeof jsonOf
    readonly objectOf: typeof objectOf
    readonly paramsOf: typeof paramsOf
    readonly presentedToken: typeof presentedToken
    readonly requiredText: typeof requiredText
    readonly segmentsOf: typeof segmentsOf
    readonly structured: typeof structured
    readonly textOf: typeof textOf
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            {
                provide: SUBJECT,
                useValue: { jsonOf, objectOf, paramsOf, presentedToken, requiredText, segmentsOf, structured, textOf },
            },
        ],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("request reading", () => {
    it("drops any version prefix", async () => {
        const policy = await build()
        expect(policy.segmentsOf("/v27.0/1/feed")).toEqual(["1", "feed"])
        expect(policy.segmentsOf("/1/feed/")).toEqual(["1", "feed"])
    })

    it("reads JSON, forms and multipart over the query", async () => {
        const policy = await build()
        expect(policy.paramsOf(request('{"a":{"b":1}}', "application/json", "a=q&c=d"))).toEqual({
            a: { b: 1 },
            c: "d",
        })
        expect(policy.paramsOf(request("a=1+2", "application/x-www-form-urlencoded"))).toEqual({ a: "1 2" })
        const multipart = '--b\r\nContent-Disposition: form-data; name="f"; filename="x.png"\r\n\r\nzz\r\n--b--\r\n'
        expect(policy.paramsOf(request(multipart, "multipart/form-data; boundary=b"))).toEqual({ f: "x.png" })
        expect(() => policy.paramsOf(request("{", "application/json"))).toThrow()
        expect(() => policy.paramsOf(request("[1]", "application/json"))).toThrow()
        expect(() => policy.paramsOf(request("x", "multipart/form-data"))).toThrow()
    })

    it("takes the token from the header first", async () => {
        const policy = await build()
        expect(policy.presentedToken(request("", "", "", { authorization: "Bearer h" }), { access_token: "q" })).toBe(
            "h",
        )
        expect(policy.presentedToken(request("", ""), { access_token: "q" })).toBe("q")
    })

    it("reads texts and structures", async () => {
        const policy = await build()
        expect(policy.textOf({ n: 5, f: true, o: {} }, "n")).toBe("5")
        expect(policy.textOf({ o: {} }, "o")).toBeNull()
        expect(() => policy.requiredText({}, "x")).toThrow()
        expect(policy.structured({ a: "[1]" }, "a")).toEqual([1])
        expect(() => policy.objectOf({ a: "[1]" }, "a")).toThrow()
        expect(() => policy.jsonOf("{", "x")).toThrow()
    })
})
