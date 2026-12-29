import type { DynamicModule, Type } from "@nestjs/common"
import { AccessKeyAuthenticatorService, AccessKeysModule } from "@modules/domain/access-keys"
import { IdentityModule } from "@modules/domain/identity"
import { McpModule } from "@modules/domain/mcp"
import { LivenessModule } from "@modules/domain/liveness"
import { SignupAccessModule, type SignupAccessOptions } from "@modules/domain/signup-access"
import type { VerifyAccessToken } from "@modules/integrations/passport"

/** The domain capabilities of the API, with the verifier of the app's own access tokens. */
export const domainModules = (
    verifyAccessToken: VerifyAccessToken,
    signupAccess: SignupAccessOptions,
    google: boolean,
): Array<Type<unknown> | DynamicModule> => [
    AccessKeysModule.register({ isGlobal: true }),
    IdentityModule.register({
        isGlobal: true,
        verifyAccessToken,
        credentialAuthenticator: AccessKeyAuthenticatorService,
    }),
    McpModule.register({ isGlobal: true }),
    LivenessModule.register({ isGlobal: true }),
    SignupAccessModule.register({ isGlobal: true, ...signupAccess, google }),
]
