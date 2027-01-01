import type { ExecutionContext } from "@nestjs/common"
import { Reflector } from "@nestjs/core"
import { Test } from "@nestjs/testing"
import { builder, mock } from "@starci/jest-preset"
import type { Request } from "express"
import { CONTROL_API } from "./control-api.decorators"
import { ControlOriginGuard } from "./control-origin.guard"
import { SimulationErrorCode } from "./errors/simulation.error"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import type { SimulationOptions } from "./simulation.options"

const build = async (headers: Record<string, string>, control = true) => {
    const handler = (): void => undefined
    if (control) Reflect.defineMetadata(CONTROL_API, true, handler)
    const moduleRef = await Test.createTestingModule({
        providers: [
            ControlOriginGuard,
            Reflector,
            {
                provide: SIMULATION_OPTIONS,
                useValue: builder<SimulationOptions>({
                    vendors: [],
                    operators: [],
                    listen: "127.0.0.1",
                    publicHost: "127.0.0.1",
                    controlHosts: ["api"],
                    vendorBasePort: 0,
                    dataDir: null,
                    uiOrigin: "http://127.0.0.1:4900",
                    webhookHosts: [],
                    version: "0.0.0",
                    slowDelayMs: 0,
                    saveDelayMs: 0,
                })(),
            },
        ],
    }).compile()
    const http = mock<ReturnType<ExecutionContext["switchToHttp"]>>()
    http.getRequest.mockReturnValue(mock<Request>({ headers }))
    const context = mock<ExecutionContext>()
    context.switchToHttp.mockReturnValue(http)
    context.getHandler.mockReturnValue(handler)
    context.getClass.mockReturnValue(class {})
    return { guard: moduleRef.get(ControlOriginGuard), context }
}

describe("ControlOriginGuard", () => {
    it.each([
        { host: "127.0.0.1:4901" },
        { host: "api:4901" },
        { host: "127.0.0.1:4901", origin: "http://localhost:4900" },
    ])("lets a program or the screens through %j", async (headers) => {
        const { guard, context } = await build(headers)

        expect(guard.canActivate(context)).toBe(true)
    })

    it.each([
        { host: "127.0.0.1:4901", origin: "https://evil.example" },
        { host: "127.0.0.1:4901", "sec-fetch-site": "cross-site" },
        { host: "rebound.example:4901" },
    ])("refuses the cross-site or foreign call %j", async (headers) => {
        const { guard, context } = await build(headers)

        expect(() => guard.canActivate(context)).toThrow(SimulationErrorCode.Forbidden)
    })

    it("leaves a door outside the control API alone", async () => {
        const { guard, context } = await build({ host: "rebound.example:4901" }, false)

        expect(guard.canActivate(context)).toBe(true)
    })
})
