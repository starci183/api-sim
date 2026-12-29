import type { DynamicModule, Type } from "@nestjs/common"
import { IdentityModule } from "@modules/domain/identity"
import { LivenessModule } from "@modules/domain/liveness"
import { SignupAccessModule, type SignupAccessOptions } from "@modules/domain/signup-access"
import type { VerifyAccessToken } from "@modules/integrations/passport"

/** The domain capabilities of the API, with the verifier of the app's own access tokens. */
export const domainModules = (
    verifyAccessToken: VerifyAccessToken,
    signupAccess: SignupAccessOptions,
): Array<Type<unknown> | DynamicModule> => [
    IdentityModule.register({ isGlobal: true, verifyAccessToken }),
    LivenessModule.register({ isGlobal: true }),
    SignupAccessModule.register({ isGlobal: true, ...signupAccess }),
]
