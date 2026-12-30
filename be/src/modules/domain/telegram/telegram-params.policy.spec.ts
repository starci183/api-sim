import { Test } from "@nestjs/testing"
import { telegramKindsSchema } from "./telegram.schema"
import {
    flagParam,
    jsonParam,
    numberParam,
    paramsOfRequest,
    paramsOfText,
    parsedJson,
    textParam,
} from "./telegram-params.policy"

const SUBJECT: unique symbol = Symbol("telegram.params.policy")

/** What is under test. */
interface Subject {
    readonly flagParam: typeof flagParam
    readonly jsonParam: typeof jsonParam
    readonly numberParam: typeof numberParam
    readonly paramsOfRequest: typeof paramsOfRequest
    readonly paramsOfText: typeof paramsOfText
    readonly parsedJson: typeof parsedJson
    readonly textParam: typeof textParam
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            {
                provide: SUBJECT,
                useValue: { flagParam, jsonParam, numberParam, paramsOfRequest, paramsOfText, parsedJson, textParam },
            },
        ],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const request = (type: string, body: string, query = "") => ({
    method: "POST",
    path: "/",
    params: {},
    query: new URLSearchParams(query),
    headers: { "content-type": type },
    rawBody: Buffer.from(body),
})

describe("the parameters of a call", () => {
    it("come from the query and the body, which wins, and JSON values keep their text", async () => {
        const subject = await build()

        const read = subject.paramsOfRequest(
            request("application/json", '{"a":1,"b":{"c":true},"d":null}', "a=0&e=5&d=kept"),
        )

        expect(["a", "b", "d", "e", "f"].map((name) => subject.textParam(read, name))).toEqual([
            "1",
            '{"c":true}',
            "kept",
            "5",
            "",
        ])
        expect(() => subject.paramsOfRequest(request("application/json", "["))).toThrow()
    })

    it("are read as a number in its bounds and as a yes", async () => {
        const subject = await build()
        const read = subject.paramsOfText("many=500&word=x&yes=True&no=0")
        const bounds = { least: 1, most: 100, fallback: 40 }

        expect(["many", "word", "none"].map((name) => subject.numberParam(read, name, bounds))).toEqual([100, 40, 40])
        expect(["yes", "no", "none"].map((name) => subject.flagParam(read, name))).toEqual([true, false, false])
    })

    it("are refused by name when their JSON is wrong", async () => {
        const subject = await build()
        const read = subject.paramsOfText('allowed_updates={"a":1}')

        expect(subject.jsonParam(read, "other", telegramKindsSchema)).toBeNull()
        const wrong = Promise.resolve().then(() => subject.jsonParam(read, "allowed_updates", telegramKindsSchema))
        await expect(wrong).rejects.toMatchObject({
            params: { message: "Bad Request: can't parse allowed updates JSON object" },
        })
        expect(subject.parsedJson("{")).toBeUndefined()
    })
})
