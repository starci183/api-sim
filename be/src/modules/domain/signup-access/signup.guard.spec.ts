import { Test } from "@nestjs/testing"
import type { ExecutionContext } from "@nestjs/common"
import type { Request } from "express"
import { mock } from "@starci/jest-preset"
import { SignupAccessError } from "./errors/signup-access.error"
import { SIGNUP_ACCESS_RULES } from "./signup-access.decorators"
import type { SignupAccessRules } from "./signup-access.contracts"
import { SignupGuard } from "./signup.guard"

class AuthController {
    signup(): void {}
    login(): void {}
    google(): void {}
}

const request = (handler: () => void, body: unknown): ExecutionContext => {
    const context = mock<ExecutionContext>()
    context.getClass.mockReturnValue(AuthController)
    context.getHandler.mockReturnValue(handler)
    const http = mock<ReturnType<ExecutionContext["switchToHttp"]>>()
    http.getRequest.mockReturnValue(mock<Request>({ body }))
    context.switchToHttp.mockReturnValue(http)
    return context
}

const build = async (allowlist: Array<string> | null): Promise<SignupGuard> => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            SignupGuard,
            {
                provide: SIGNUP_ACCESS_RULES,
                useValue: mock<SignupAccessRules>({ allowlist }),
            },
        ],
    }).compile()
    return moduleRef.get(SignupGuard)
}

const { signup, login, google } = AuthController.prototype

describe("SignupGuard", () => {
    it("admits any address while sign-up is open", async () => {
        const guard = await build(null)

        expect(guard.canActivate(request(signup, { email: "bo@example.test" }))).toBe(true)
        expect(guard.canActivate(request(google, {}))).toBe(true)
    })

    it("admits a listed address, however it is written, and refuses another", async () => {
        const guard = await build(["ann@example.test"])

        expect(guard.canActivate(request(signup, { email: " Ann@Example.test " }))).toBe(true)
        expect(() => guard.canActivate(request(signup, { email: "bo@example.test" }))).toThrow(SignupAccessError)
    })

    it("leaves the provider doors open for the people of the list", async () => {
        const guard = await build(["ann@example.test"])

        expect(guard.canActivate(request(google, {}))).toBe(true)
    })

    it("refuses every address while sign-up is closed, and the provider doors with it", async () => {
        const guard = await build([])

        expect(() => guard.canActivate(request(signup, { email: "ann@example.test" }))).toThrow(SignupAccessError)
        expect(() => guard.canActivate(request(google, {}))).toThrow(SignupAccessError)
    })

    it("leaves the other sign-in doors and a body without an address alone", async () => {
        const guard = await build([])

        expect(guard.canActivate(request(login, { email: "ann@example.test" }))).toBe(true)
        expect(guard.canActivate(request(signup, {}))).toBe(true)
    })
})
