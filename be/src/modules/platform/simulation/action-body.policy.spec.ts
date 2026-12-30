import { Test } from "@nestjs/testing"
import { ACTION_BODY_LIMIT_BYTES, isActionRequest, isShopRequest, SHOP_BODY_LIMIT_BYTES } from "./action-body.policy"
import { PICTURE_MAX_URL_LENGTH } from "@modules/platform/simulation-vendor"

const SUBJECT: unique symbol = Symbol("simulation.action-body.policy")

/** The function under test. */
interface Subject {
    readonly isActionRequest: typeof isActionRequest
    readonly isShopRequest: typeof isShopRequest
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { isActionRequest, isShopRequest } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the action door", () => {
    it("is a POST to a vendor and an action under _sim, whatever the case, final slash and query", async () => {
        const subject = await build()

        for (const url of ["/_sim/zalo/messages", "/_SIM/meta/sendMessage/?x=1", "/_sim/zalo/follow?a=/b/c"])
            expect(subject.isActionRequest("POST", url)).toBe(true)
    })

    it("is also a POST to the MCP door, which runs the same actions", async () => {
        const subject = await build()

        expect(subject.isActionRequest("POST", "/mcp")).toBe(true)
        expect(subject.isActionRequest("POST", "/MCP/")).toBe(true)
        expect(subject.isActionRequest("GET", "/mcp")).toBe(false)
        expect(subject.isActionRequest("POST", "/mcp-keys")).toBe(false)
    })

    it("is no other method, root or depth, and no missing part", async () => {
        const subject = await build()
        const calls: ReadonlyArray<readonly [string | undefined, string | undefined]> = [
            ["PUT", "/_sim/zalo/messages"],
            [undefined, "/_sim/zalo/messages"],
            ["POST", undefined],
            ["POST", ""],
            ["POST", "/_sim/reset"],
            ["POST", "/_sim/deliveries/1/replay"],
            ["POST", "/_sim//messages"],
            ["POST", "/_sim/zalo//"],
            ["POST", "/api/zalo/messages"],
        ]

        expect(calls.filter(([method, url]) => subject.isActionRequest(method, url))).toEqual([])
    })

    it("has room for a data URL of a one megabyte picture", () => {
        expect(ACTION_BODY_LIMIT_BYTES).toBeGreaterThan(PICTURE_MAX_URL_LENGTH)
    })
})

describe("the doors that carry pictures", () => {
    it("are a new shop, a changed one and a world, and nothing else", async () => {
        const subject = await build()
        const asked = (method: string, url: string): boolean => subject.isShopRequest(method, url)

        expect(asked("POST", "/_sim/shops")).toBe(true)
        expect(asked("PATCH", "/_sim/shops/tiem-mau/")).toBe(true)
        expect(asked("POST", "/_sim/world?check=true")).toBe(true)
        expect(asked("GET", "/_sim/world")).toBe(false)
        expect(asked("PATCH", "/_sim/shops")).toBe(false)
        expect(asked("PATCH", "/_sim/profiles/p-an")).toBe(false)
        expect(asked("POST", "/_sim/world/sample")).toBe(false)
        expect(asked("POST", "/auth/world")).toBe(false)
        expect(SHOP_BODY_LIMIT_BYTES).toBe(8_388_608)
    })
})
