import { Injectable, type CanActivate, type ExecutionContext } from "@nestjs/common"
import type { Reflector } from "@nestjs/core"
import { PassportError, type VerifyAccessToken } from "@modules/integrations/passport"
import { InjectReflector } from "@modules/platform/composition"
import type { Principal } from "@modules/platform/cqrs"
import { requestOf } from "@modules/platform/http-security"
import { CONTROL_API } from "@modules/platform/simulation"
import { unwrapOutcome } from "@modules/platform/primitives"
import { admit } from "./admission.policy"
import type { CredentialAuthenticator, CredentialMetadata } from "./credential.contracts"
import { IdentityError } from "./errors/identity.error"
import type { PublicMetadata } from "./identity.contracts"
import {
    CREDENTIAL_KEY,
    InjectAccessTokenVerifier,
    InjectCredentialAuthenticator,
    PUBLIC_KEY,
} from "./identity.decorators"

const bearerToken = (authorization: string | undefined): string | undefined => {
    const [scheme, token, extra] = authorization?.split(" ") ?? []
    return scheme?.toLowerCase() === "bearer" && token && extra === undefined ? token : undefined
}

@Injectable()
/**
 * The fourth app guard and default-deny gate: a credential door requires the matching principal from `CredentialGuard`,
 * a public door states its reason, and every other door requires a principal verified from the app's own access token; a
 * door of the control API also takes a person's access key, so a test program needs no password. It never calls another guard.
 */
export class AuthGuard implements CanActivate {
    constructor(
        @InjectReflector() private readonly reflector: Reflector,
        @InjectAccessTokenVerifier() private readonly verifyAccessToken: VerifyAccessToken,
        @InjectCredentialAuthenticator() private readonly authenticator: CredentialAuthenticator,
    ) {}

    /** Verifies session tokens only for doors without public or credential metadata, then applies the admission policy. */
    async canActivate(context: ExecutionContext): Promise<boolean> {
        const targets = [context.getHandler(), context.getClass()]
        const required = this.reflector.getAllAndOverride<CredentialMetadata | undefined>(CREDENTIAL_KEY, targets)
        const metadata = this.reflector.getAllAndOverride<PublicMetadata | undefined>(PUBLIC_KEY, targets)
        const credential =
            required === undefined ? undefined : { required, principal: requestOf(context).credentialPrincipal }
        let principal: Principal | undefined
        if (metadata === undefined && required === undefined) {
            const request = requestOf(context)
            const token = bearerToken(request.headers.authorization)
            if (token !== undefined) {
                const verified = await this.verifyAccessToken(token)
                if (verified.kind === "ok") principal = verified.value
                else if (this.reflector.getAllAndOverride<boolean | undefined>(CONTROL_API, targets) === true) {
                    principal = await this.keyHolder(request.headers.authorization ?? "")
                }
                if (principal !== undefined) request.principal = principal
            }
        }
        unwrapOutcome(admit(metadata, principal, credential), IdentityError)
        return true
    }

    /** The owner of the access key in the header; undefined when it is no key that stands. */
    private async keyHolder(authorization: string): Promise<Principal | undefined> {
        try {
            const { subject, workspaceId } = await this.authenticator.authenticate({ kind: "api-key" }, authorization)
            return { id: workspaceId, role: "authenticated", accessKeyId: subject }
        } catch (error) {
            if (error instanceof PassportError) return undefined
            throw error
        }
    }
}
