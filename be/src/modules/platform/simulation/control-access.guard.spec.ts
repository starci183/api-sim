import type { ExecutionContext } from "@nestjs/common"
import { Reflector } from "@nestjs/core"
import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import type { Request } from "express"
import { AN, KEY_OF_AN } from "@tests/fixtures/builders/simulation.builder"
import type { ControlCaller } from "./control-access.contracts"
import { ControlAccessGuard } from "./control-access.guard"
import { ControlAccessService } from "./control-access.service"
import { CONTROL_API, KEY_DOOR, PERSON_DOOR, type ShopDoor } from "./control-api.decorators"
import { ControlShopService } from "./control-shop.service"
import { SimulationErrorCode } from "./errors/simulation.error"

/** What a case sends. */
interface Call {
    readonly caller?: ControlCaller
    readonly keyDoor?: ShopDoor
    readonly personDoor?: ShopDoor
    readonly query?: Record<string, string>
    readonly params?: Record<string, string>
    readonly body?: object
    readonly isOperator?: boolean
}

const build = async ({ caller = AN, keyDoor, personDoor, query = {}, params = {}, body, isOperator }: Call) => {
    const handler = (): void => undefined
    Reflect.defineMetadata(CONTROL_API, true, handler)
    if (keyDoor) Reflect.defineMetadata(KEY_DOOR, keyDoor, handler)
    if (personDoor) Reflect.defineMetadata(PERSON_DOOR, personDoor, handler)
    const shops = mock<ControlShopService>()
    const access = mock<ControlAccessService>()
    access.isOpenTo.mockImplementation((id) => id === "mine")
    access.isOperator.mockReturnValue(isOperator === true)
    const moduleRef = await Test.createTestingModule({
        providers: [
            ControlAccessGuard,
            Reflector,
            { provide: ControlAccessService, useValue: access },
            { provide: ControlShopService, useValue: shops },
        ],
    }).compile()
    const http = mock<ReturnType<ExecutionContext["switchToHttp"]>>()
    const request: Request = mock<Request>({ query, params, body })
    Object.defineProperty(request, "principal", { value: { ...caller, role: "authenticated" } })
    http.getRequest.mockReturnValue(request)
    const context = mock<ExecutionContext>()
    context.switchToHttp.mockReturnValue(http)
    context.getHandler.mockReturnValue(handler)
    context.getClass.mockReturnValue(ControlAccessGuard)
    context.getType.mockReturnValue("http")
    return { guard: moduleRef.get(ControlAccessGuard), context, shops }
}

describe("ControlAccessGuard", () => {
    it("lets an operator through any door, marked or not", async () => {
        const { guard, context } = await build({ query: { shop: "other" }, isOperator: true })

        expect(guard.canActivate(context)).toBe(true)
    })

    it.each<[string, Call]>([
        ["their shop in the query", { keyDoor: "shop", query: { shop: "mine" } }],
        ["their shop in the path", { keyDoor: "id", params: { id: "mine" } }],
        ["the stream of their shop", { keyDoor: "only", query: { only: "mine" } }],
        ["a door that answers their own shops alone", { keyDoor: "own" }],
        ["a door that tells of no shop", { keyDoor: "none" }],
    ])("admits a person and a key to %s", async (_case, call) => {
        const person = await build(call)
        const key = await build({ ...call, caller: KEY_OF_AN })

        expect(person.guard.canActivate(person.context)).toBe(true)
        expect(key.guard.canActivate(key.context)).toBe(true)
    })

    it("asks whether the delivery in the path is of a shop of the caller", async () => {
        const { guard, context, shops } = await build({
            keyDoor: "delivery",
            params: { id: "dlv_1" },
            caller: KEY_OF_AN,
        })

        expect(guard.canActivate(context)).toBe(true)
        expect(shops.requireDelivery).toHaveBeenCalledWith("dlv_1", expect.objectContaining(KEY_OF_AN))
    })

    it.each<[string, Call]>([
        ["the list asked about another shop", { keyDoor: "own", query: { only: "other" } }],
        ["another shop", { keyDoor: "shop", query: { shop: "other" } }],
        ["another shop in the body", { keyDoor: "body", body: { shop: "other" } }],
        ["two shops at once", { keyDoor: "body", body: { shop: ["mine", "other"] } }],
    ])("says not found to a person and a key at %s", async (_case, call) => {
        const person = await build(call)
        const key = await build({ ...call, caller: KEY_OF_AN })

        expect(() => person.guard.canActivate(person.context)).toThrow(SimulationErrorCode.NotFound)
        expect(() => key.guard.canActivate(key.context)).toThrow(SimulationErrorCode.NotFound)
    })

    it("asks for a shop where none is named, which would mean the first of the simulator", async () => {
        const person = await build({ keyDoor: "shop" })
        const key = await build({ keyDoor: "shop", caller: KEY_OF_AN })

        expect(() => person.guard.canActivate(person.context)).toThrow(SimulationErrorCode.InputInvalid)
        expect(() => key.guard.canActivate(key.context)).toThrow(SimulationErrorCode.NotFound)
    })

    it("keeps a key out of a door for people", async () => {
        const call: Call = { personDoor: "body", body: { shop: "mine" } }
        const person = await build(call)
        const key = await build({ ...call, caller: KEY_OF_AN })

        expect(person.guard.canActivate(person.context)).toBe(true)
        expect(() => key.guard.canActivate(key.context)).toThrow(SimulationErrorCode.NotFound)
    })

    it("closes a door without a mark to everybody but the operators", async () => {
        const person = await build({ query: { shop: "mine" } })
        const key = await build({ query: { shop: "mine" }, caller: KEY_OF_AN })

        expect(() => person.guard.canActivate(person.context)).toThrow(SimulationErrorCode.Forbidden)
        expect(() => key.guard.canActivate(key.context)).toThrow(SimulationErrorCode.NotFound)
    })
})
