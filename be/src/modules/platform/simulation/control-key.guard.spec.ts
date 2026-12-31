import type { ExecutionContext } from "@nestjs/common"
import { Reflector } from "@nestjs/core"
import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import type { Request } from "express"
import { CONTROL_API, KEY_DOOR, type KeyDoorShop } from "./control-api.decorators"
import { ControlKeyGuard } from "./control-key.guard"
import { ControlShopService } from "./control-shop.service"
import { SimulationErrorCode } from "./errors/simulation.error"

/** What a case sends. */
interface Call {
    readonly keyId?: string
    readonly door?: KeyDoorShop
    readonly query?: Record<string, string>
    readonly params?: Record<string, string>
}

const build = async ({ keyId, door, query = {}, params = {} }: Call) => {
    const handler = (): void => undefined
    Reflect.defineMetadata(CONTROL_API, true, handler)
    if (door) Reflect.defineMetadata(KEY_DOOR, door, handler)
    const shops = mock<ControlShopService>()
    shops.isMadeBy.mockImplementation((id, key) => id === "mine" && key === "key-1")
    const moduleRef = await Test.createTestingModule({
        providers: [ControlKeyGuard, Reflector, { provide: ControlShopService, useValue: shops }],
    }).compile()
    const principal = { id: "person", role: "authenticated", accessKeyId: keyId }
    const http = mock<ReturnType<ExecutionContext["switchToHttp"]>>()
    const request: Request = mock<Request>({ query, params })
    Object.defineProperty(request, "principal", { value: principal })
    http.getRequest.mockReturnValue(request)
    const context = mock<ExecutionContext>()
    context.switchToHttp.mockReturnValue(http)
    context.getHandler.mockReturnValue(handler)
    context.getClass.mockReturnValue(ControlKeyGuard)
    context.getType.mockReturnValue("http")
    return { guard: moduleRef.get(ControlKeyGuard), context, shops }
}

describe("ControlKeyGuard", () => {
    it("lets a signed-in person through any door", async () => {
        const { guard, context } = await build({ query: { shop: "other" } })

        expect(guard.canActivate(context)).toBe(true)
    })

    it.each<[string, Call]>([
        ["its shop in the query", { door: "shop", query: { shop: "mine" } }],
        ["its shop in the path", { door: "id", params: { id: "mine" } }],
        ["the stream of its shop", { door: "only", query: { only: "mine" } }],
        ["a door that answers its own shops alone", { door: "own" }],
        ["a door that tells of no shop", { door: "none" }],
    ])("admits a key to %s", async (_case, call) => {
        const { guard, context } = await build({ ...call, keyId: "key-1" })

        expect(guard.canActivate(context)).toBe(true)
    })

    it("asks whether the delivery in the path is of a shop of the key", async () => {
        const { guard, context, shops } = await build({ door: "delivery", params: { id: "dlv_1" }, keyId: "key-1" })

        expect(guard.canActivate(context)).toBe(true)
        expect(shops.requireDelivery).toHaveBeenCalledWith("dlv_1", "key-1")
    })

    it.each<[string, Call]>([
        ["a door not opened to keys", { query: { shop: "mine" } }],
        ["the list asked about another shop", { door: "own", query: { only: "other" } }],
        ["another shop", { door: "shop", query: { shop: "other" } }],
        ["no shop named, which would mean the first", { door: "shop" }],
        ["the shop named in the query of a door that reads the path", { door: "id", query: { id: "mine" } }],
    ])("says not found to a key at %s", async (_case, call) => {
        const { guard, context } = await build({ ...call, keyId: "key-1" })

        expect(() => guard.canActivate(context)).toThrow(SimulationErrorCode.NotFound)
    })
})
