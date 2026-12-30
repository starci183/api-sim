import type { DynamicModule } from "@nestjs/common"
import {
    AccessKeyAuthenticatorService,
    AccessKeyCredentialsService,
    AccessKeysModule,
} from "@modules/domain/access-keys"
import { CROSS_VENDOR_SCENARIOS } from "@modules/domain/cross-vendor-scenarios"
import { DYNAMICS365_SCENARIOS } from "@modules/domain/dynamics365"
import { GOOGLE_SCENARIOS } from "@modules/domain/google"
import { IdentityModule } from "@modules/domain/identity"
import { AGODA_SCENARIOS } from "@modules/domain/agoda"
import { EXPEDIA_SCENARIOS } from "@modules/domain/expedia"
import { MISA_SCENARIOS } from "@modules/domain/misa"
import { McpModule } from "@modules/domain/mcp"
import { META_SCENARIOS } from "@modules/domain/meta"
import { LivenessModule } from "@modules/domain/liveness"
import { ScenariosModule } from "@modules/domain/scenarios"
import { BOOKING_SCENARIOS } from "@modules/domain/booking"
import { SEPAY_SCENARIOS } from "@modules/domain/sepay"
import { SignupAccessModule, SignupAdmissionService, type SignupAccessOptions } from "@modules/domain/signup-access"
import { TELEGRAM_SCENARIOS } from "@modules/domain/telegram"
import { TIKTOK_SCENARIOS } from "@modules/domain/tiktok"
import { TRAVELOKA_SCENARIOS } from "@modules/domain/traveloka"
import { TRIP_SCENARIOS } from "@modules/domain/trip"
import { KIOTVIET_SCENARIOS } from "@modules/domain/kiotviet"
import { HARAVAN_SCENARIOS } from "@modules/domain/haravan"
import { SAPO_SCENARIOS } from "@modules/domain/sapo"
import { ZALO_SCENARIOS } from "@modules/domain/zalo"
import type { VerifyAccessToken } from "@modules/integrations/passport"

/** The domain capabilities of the API, with the verifier of the app's own access tokens. */
export const domainModules = (
    verifyAccessToken: VerifyAccessToken,
    signupAccess: SignupAccessOptions,
    google: boolean,
): Array<DynamicModule> => [
    AccessKeysModule.register({ isGlobal: true }),
    IdentityModule.register({
        isGlobal: true,
        verifyAccessToken,
        credentialAuthenticator: AccessKeyAuthenticatorService,
        accountCredentials: AccessKeyCredentialsService,
        externalAdmission: SignupAdmissionService,
    }),
    // The demo stories: one book for each vendor.
    ScenariosModule.register({
        isGlobal: true,
        books: [
            ZALO_SCENARIOS,
            SEPAY_SCENARIOS,
            META_SCENARIOS,
            TELEGRAM_SCENARIOS,
            GOOGLE_SCENARIOS,
            TIKTOK_SCENARIOS,
            MISA_SCENARIOS,
            AGODA_SCENARIOS,
            EXPEDIA_SCENARIOS,
            BOOKING_SCENARIOS,
            DYNAMICS365_SCENARIOS,
            TRIP_SCENARIOS,
            TRAVELOKA_SCENARIOS,
            KIOTVIET_SCENARIOS,
            HARAVAN_SCENARIOS,
            SAPO_SCENARIOS,
            CROSS_VENDOR_SCENARIOS,
        ],
    }),
    McpModule.register({ isGlobal: true }),
    LivenessModule.register({ isGlobal: true }),
    SignupAccessModule.register({ isGlobal: true, ...signupAccess, google }),
]
