import { Module, type DynamicModule } from "@nestjs/common"
import { APP_FILTER, APP_GUARD } from "@nestjs/core"
import { AuthGuard, CredentialGuard } from "@modules/domain/identity"
import { SignupGuard } from "@modules/domain/signup-access"
import { passportKit } from "@modules/integrations/passport"
import { ErrorsFilter } from "@modules/platform/errors"
import { OriginGuard, RateLimitGuard } from "@modules/platform/http-security"
import { ControlAccessGuard, ControlOriginGuard } from "@modules/platform/simulation"
import { platformModules } from "./compose/platform"
import { domainModules } from "./compose/domain"
import { systemModules } from "./compose/system"
import { apiModules } from "./compose/api"
import { realtimeModules } from "./compose/realtime"
import { webhooksModules } from "./compose/webhooks"
import { integrationModules, integrationProviders } from "./compose/integrations"
import type { ApiOptions } from "./api.options"

@Module({})
/** Composition root of the API: it spreads the composition groups of `compose/`, and the four guards run in a fixed order. */
export class AppModule {
    /** Builds the module from options parsed once at boot; nothing here reads the environment. */
    static register(options: ApiOptions): DynamicModule {
        const passport = passportKit(options.passport)
        return {
            module: AppModule,
            imports: [
                ...platformModules(options),
                ...integrationModules(options),
                ...domainModules(
                    passport.verify,
                    options.signupAccess,
                    (options.passport.providers ?? []).some(({ id }) => id === "google"),
                ),
                ...systemModules(),
                ...apiModules(),
                ...realtimeModules(),
                ...webhooksModules(),
            ],
            providers: [
                ...integrationProviders(options, passport.verify),
                { provide: APP_FILTER, useClass: ErrorsFilter },
                { provide: APP_GUARD, useClass: RateLimitGuard },
                { provide: APP_GUARD, useClass: OriginGuard },
                { provide: APP_GUARD, useClass: CredentialGuard },
                { provide: APP_GUARD, useClass: AuthGuard },
                // After the four: each decides only its own doors, the control API and sign-up.
                // AuthGuard has said who calls; a person and an access key are then kept to their own shops.
                { provide: APP_GUARD, useClass: ControlAccessGuard },
                { provide: APP_GUARD, useClass: ControlOriginGuard },
                { provide: APP_GUARD, useClass: SignupGuard },
            ],
        }
    }
}
