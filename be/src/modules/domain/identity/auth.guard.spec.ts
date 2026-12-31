import type { ExecutionContext } from "@nestjs/common"
import { Reflector } from "@nestjs/core"
import { Test } from "@nestjs/testing"
import type { Request } from "express"
import { mock } from "@starci/jest-preset"
import type { Principal } from "@modules/platform/cqrs"
import { ok, refused } from "@modules/platform/primitives"
import { PassportError, PassportErrorCode } from "@modules/integrations/passport"
import { CONTROL_API } from "@modules/platform/simulation"
import type { VerifyAccessToken } from "@modules/integrations/passport"
import { AuthGuard } from "./auth.guard"
import type { CredentialAuthenticator, CredentialMetadata, CredentialPrincipal } from "./credential.contracts"
import { IdentityErrorCode } from "./errors/identity.error"
import type { PublicMetadata } from "./identity.contracts"
import { PublicReason } from "./identity.contracts"
import { ACCESS_TOKEN_VERIFIER, CREDENTIAL_AUTHENTICATOR, CREDENTIAL_KEY, PUBLIC_KEY } from "./identity.decorators"

const principal: Principal = { id: "user-1", role: "authenticated" }
const API_KEY: CredentialPrincipal = { kind: "api-key", subject: "key-1", workspaceId: "ws-1" }
const TOOL_TOKEN: CredentialPrincipal = { kind: "tool-token", subject: "tool-1", workspaceId: "ws-1" }

/** The slice of the request the guard reads; an absent principal is an explicit undefined, never a mock function. */
interface GuardRequest {
    headers: Request["headers"]
    principal: Principal | undefined
    credentialPrincipal: CredentialPrincipal | undefined
}

interface TokenVerifierDouble {
    verify: VerifyAccessToken
}

const build = async (metadata: PublicMetadata | undefined, credential?: CredentialMetadata, isControlDoor = false) => {
    const verifier = mock<TokenVerifierDouble>()
    const reflector = mock<Reflector>()
    const marks = new Map<unknown, unknown>([
        [CREDENTIAL_KEY, credential],
        [PUBLIC_KEY, metadata],
        [CONTROL_API, isControlDoor],
    ])
    reflector.getAllAndOverride.mockImplementation((key: unknown) => marks.get(key))
    const authenticator = mock<CredentialAuthenticator>()
    const moduleRef = await Test.createTestingModule({
        providers: [
            AuthGuard,
            { provide: Reflector, useValue: reflector },
            { provide: ACCESS_TOKEN_VERIFIER, useFactory: () => verifier.verify },
            { provide: CREDENTIAL_AUTHENTICATOR, useValue: authenticator },
        ],
    }).compile()
    return { guard: moduleRef.get(AuthGuard), verify: verifier.verify, authenticator }
}

const contextOf = (
    authorization: string | undefined,
    credentialPrincipal?: CredentialPrincipal,
    sessionPrincipal?: Principal,
) => {
    const request = mock<GuardRequest>({
        headers: authorization === undefined ? {} : { authorization },
        principal: sessionPrincipal,
        credentialPrincipal,
    })
    const http = mock<ReturnType<ExecutionContext["switchToHttp"]>>()
    http.getRequest.mockReturnValue(request)
    const context = mock<ExecutionContext>()
    context.getHandler.mockReturnValue(() => undefined)
    context.getClass.mockReturnValue(class Door {})
    context.getType.mockReturnValue("http")
    context.switchToHttp.mockReturnValue(http)
    return { context, request }
}

describe("AuthGuard", () => {
    it("lets a public door through without reading a token", async () => {
        const { guard, verify } = await build({ reason: PublicReason.Health })
        const { context } = contextOf("Bearer token")

        await expect(guard.canActivate(context)).resolves.toBe(true)

        expect(verify).not.toHaveBeenCalled()
    })

    it("admits a door that is not public for a verified bearer token and records the principal on the request", async () => {
        const { guard, verify } = await build(undefined)
        verify.mockResolvedValue(ok(principal))
        const { context, request } = contextOf("Bearer signed-token")

        await expect(guard.canActivate(context)).resolves.toBe(true)

        expect(verify).toHaveBeenCalledWith("signed-token")
        expect(request.principal).toEqual(principal)
    })
})

describe("AuthGuard credential doors", () => {
    it("admits a credential door with the required principal without verifying a session token", async () => {
        const { guard, verify } = await build(undefined, { kind: "api-key" })
        verify.mockResolvedValue(ok(principal))
        const { context, request } = contextOf("Bearer signed-token", API_KEY)

        await expect(guard.canActivate(context)).resolves.toBe(true)

        expect(verify).not.toHaveBeenCalled()
        expect(request.credentialPrincipal).toEqual(API_KEY)
        expect(request.principal).toBeUndefined()
    })

    it.each([
        { label: "missing", credentialPrincipal: undefined },
        { label: "of another kind", credentialPrincipal: TOOL_TOKEN },
    ])(
        "refuses a credential door when its credential principal is $label, even with a valid session",
        async ({ credentialPrincipal }) => {
            const { guard, verify } = await build(undefined, { kind: "api-key" })
            verify.mockResolvedValue(ok(principal))
            const { context } = contextOf("Bearer signed-token", credentialPrincipal, principal)

            await expect(guard.canActivate(context)).rejects.toThrow(IdentityErrorCode.Unauthenticated)

            expect(verify).not.toHaveBeenCalled()
        },
    )

    it.each([
        { label: "missing", credentialPrincipal: undefined },
        { label: "of another kind", credentialPrincipal: TOOL_TOKEN },
    ])(
        "refuses a credential door with public metadata when its credential principal is $label",
        async ({ credentialPrincipal }) => {
            const { guard, verify } = await build({ reason: PublicReason.Health }, { kind: "api-key" })
            const { context } = contextOf("Bearer signed-token", credentialPrincipal, principal)

            await expect(guard.canActivate(context)).rejects.toThrow(IdentityErrorCode.Unauthenticated)

            expect(verify).not.toHaveBeenCalled()
        },
    )

    it("refuses a door that is not public when the token fails verification", async () => {
        const { guard, verify } = await build(undefined)
        verify.mockResolvedValue(refused(PassportErrorCode.AccessTokenInvalid))
        const { context, request } = contextOf("bearer forged-token")

        await expect(guard.canActivate(context)).rejects.toThrow(IdentityErrorCode.Unauthenticated)

        expect(request.principal).toBeUndefined()
    })

    it.each([
        ["no authorization header", undefined],
        ["another scheme", "Basic dXNlcjpwYXNz"],
        ["a scheme without a token", "Bearer"],
        ["a token followed by more text", "Bearer one two"],
    ])("refuses a door that is not public with %s, without calling the verifier", async (_label, authorization) => {
        const { guard, verify } = await build(undefined)
        const { context } = contextOf(authorization)

        await expect(guard.canActivate(context)).rejects.toThrow(IdentityErrorCode.Unauthenticated)

        expect(verify).not.toHaveBeenCalled()
    })
})

describe("AuthGuard access keys at the control doors", () => {
    it("admits an access key at a control door and records the owner of the key as the caller", async () => {
        const { guard, verify, authenticator } = await build(undefined, undefined, true)
        verify.mockResolvedValue(refused(PassportErrorCode.AccessTokenInvalid))
        authenticator.authenticate.mockResolvedValue(API_KEY)
        const { context, request } = contextOf("Bearer apisim_key.secret")

        await expect(guard.canActivate(context)).resolves.toBe(true)

        expect(authenticator.authenticate).toHaveBeenCalledWith({ kind: "api-key" }, "Bearer apisim_key.secret")
        expect(request.principal).toEqual({ id: "ws-1", role: "authenticated", accessKeyId: "key-1" })
    })

    it("refuses at a control door what is neither a session token nor a key", async () => {
        const { guard, verify, authenticator } = await build(undefined, undefined, true)
        verify.mockResolvedValue(refused(PassportErrorCode.AccessTokenInvalid))
        authenticator.authenticate.mockRejectedValue(new PassportError({ code: PassportErrorCode.ApiKeyRejected }))
        const { context, request } = contextOf("Bearer forged-token")

        await expect(guard.canActivate(context)).rejects.toThrow(IdentityErrorCode.Unauthenticated)

        expect(request.principal).toBeUndefined()
    })

    it("does not try an access key at a door that is no control door", async () => {
        const { guard, verify, authenticator } = await build(undefined)
        verify.mockResolvedValue(refused(PassportErrorCode.AccessTokenInvalid))
        const { context } = contextOf("Bearer apisim_key.secret")

        await expect(guard.canActivate(context)).rejects.toThrow(IdentityErrorCode.Unauthenticated)

        expect(authenticator.authenticate).not.toHaveBeenCalled()
    })

    it("passes on a failure that is not a refusal of the key", async () => {
        const { guard, verify, authenticator } = await build(undefined, undefined, true)
        verify.mockResolvedValue(refused(PassportErrorCode.AccessTokenInvalid))
        const outage = new Error("the store is away")
        authenticator.authenticate.mockRejectedValue(outage)
        const { context } = contextOf("Bearer apisim_key.secret")

        await expect(guard.canActivate(context)).rejects.toBe(outage)
    })
})
