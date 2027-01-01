import type { DynamicModule } from "@nestjs/common"
import { MonitorModule } from "@starci/monitor"
import { IDENTITY_ERROR_KINDS, IDENTITY_MESSAGES } from "@modules/domain/identity"
import { PASSPORT_ERROR_KINDS } from "@modules/integrations/passport"
import { ClockModule } from "@modules/platform/clock"
import { CONFIG_ERROR_KINDS } from "@modules/platform/config"
import { CqrsModule } from "@modules/platform/cqrs"
import { DATABASE_ERROR_KINDS, DatabaseModule } from "@modules/platform/database"
import { CORE_ENTITIES } from "@modules/platform/database/entities"
import { ERRORS_MESSAGES, ErrorsModule } from "@modules/platform/errors"
import { HTTP_SECURITY_ERROR_KINDS, HTTP_SECURITY_MESSAGES, HttpSecurityModule } from "@modules/platform/http-security"
import { I18nModule } from "@modules/platform/i18n"
import { IdsModule } from "@modules/platform/ids"
import { HTTP_ERROR_KINDS, HTTP_MESSAGES, HttpModule } from "@modules/platform/http"
import { currentCorrelationId, LOGGER, LoggingModule } from "@modules/platform/logging"
import { RealtimeModule } from "@modules/platform/realtime"
import { RetryModule } from "@modules/platform/retry"
import { SimActivityModule } from "@modules/platform/sim-activity"
import { SIMULATION_ERROR_KINDS, SIMULATION_MESSAGES, SimulationModule } from "@modules/platform/simulation"
import { SEPAY_ERROR_KINDS, SEPAY_MESSAGES, SEPAY_VENDOR } from "@modules/domain/sepay"
import { META_ERROR_KINDS, META_MESSAGES, META_VENDOR } from "@modules/domain/meta"
import { TIKTOK_ERROR_KINDS, TIKTOK_MESSAGES, TIKTOK_VENDOR } from "@modules/domain/tiktok"
import { GOOGLE_ERROR_KINDS, GOOGLE_MESSAGES, GOOGLE_VENDOR } from "@modules/domain/google"
import { TELEGRAM_ERROR_KINDS, TELEGRAM_MESSAGES, TELEGRAM_VENDOR } from "@modules/domain/telegram"
import { TRAVELOKA_ERROR_KINDS, TRAVELOKA_MESSAGES, TRAVELOKA_VENDOR } from "@modules/domain/traveloka"
import { TRIP_ERROR_KINDS, TRIP_MESSAGES, TRIP_VENDOR } from "@modules/domain/trip"
import { KIOTVIET_ERROR_KINDS, KIOTVIET_MESSAGES, KIOTVIET_VENDOR } from "@modules/domain/kiotviet"
import { HARAVAN_ERROR_KINDS, HARAVAN_MESSAGES, HARAVAN_VENDOR } from "@modules/domain/haravan"
import { SAPO_ERROR_KINDS, SAPO_MESSAGES, SAPO_VENDOR } from "@modules/domain/sapo"
import { ZALO_ERROR_KINDS, ZALO_MESSAGES, ZALO_VENDOR } from "@modules/domain/zalo"
import { AGODA_ERROR_KINDS, AGODA_MESSAGES, AGODA_VENDOR } from "@modules/domain/agoda"
import { EXPEDIA_ERROR_KINDS, EXPEDIA_MESSAGES, EXPEDIA_VENDOR } from "@modules/domain/expedia"
import { BOOKING_ERROR_KINDS, BOOKING_MESSAGES, BOOKING_VENDOR } from "@modules/domain/booking"
import { DYNAMICS365_ERROR_KINDS, DYNAMICS365_MESSAGES, DYNAMICS365_VENDOR } from "@modules/domain/dynamics365"
import { SCENARIOS_ERROR_KINDS, SCENARIOS_MESSAGES } from "@modules/domain/scenarios"
import { ACCESS_KEYS_ERROR_KINDS, ACCESS_KEYS_MESSAGES } from "@modules/domain/access-keys"
import { MCP_ERROR_KINDS, MCP_MESSAGES } from "@modules/domain/mcp"
import { SIGNUP_ACCESS_ERROR_KINDS, SIGNUP_ACCESS_MESSAGES } from "@modules/domain/signup-access"
import { MISA_ERROR_KINDS, MISA_MESSAGES, MISA_VENDOR } from "@modules/domain/misa"
import { EZCLOUD_VENDOR, IPOS_VENDOR } from "@modules/domain/key-vendors"
import type { ApiOptions } from "../api.options"

/** Every vendor of the simulator, in the order of its port; each brings its kinds and messages below. */
const VENDORS = [
    SEPAY_VENDOR,
    META_VENDOR,
    GOOGLE_VENDOR,
    TIKTOK_VENDOR,
    ZALO_VENDOR,
    TELEGRAM_VENDOR,
    KIOTVIET_VENDOR,
    HARAVAN_VENDOR,
    SAPO_VENDOR,
    AGODA_VENDOR,
    EXPEDIA_VENDOR,
    MISA_VENDOR,
    EZCLOUD_VENDOR,
    IPOS_VENDOR,
    BOOKING_VENDOR,
    DYNAMICS365_VENDOR,
    TRIP_VENDOR,
    TRAVELOKA_VENDOR,
]

/** The messages of every vendor that has some of its own. */
const VENDOR_MESSAGES = [
    SEPAY_MESSAGES,
    META_MESSAGES,
    TIKTOK_MESSAGES,
    GOOGLE_MESSAGES,
    ZALO_MESSAGES,
    TELEGRAM_MESSAGES,
    KIOTVIET_MESSAGES,
    HARAVAN_MESSAGES,
    SAPO_MESSAGES,
    AGODA_MESSAGES,
    EXPEDIA_MESSAGES,
    TRIP_MESSAGES,
    TRAVELOKA_MESSAGES,
    BOOKING_MESSAGES,
    MISA_MESSAGES,
    DYNAMICS365_MESSAGES,
]

/** The error kinds of every vendor that has some of its own. */
const VENDOR_ERROR_KINDS = [
    SEPAY_ERROR_KINDS,
    META_ERROR_KINDS,
    TIKTOK_ERROR_KINDS,
    GOOGLE_ERROR_KINDS,
    ZALO_ERROR_KINDS,
    TELEGRAM_ERROR_KINDS,
    KIOTVIET_ERROR_KINDS,
    HARAVAN_ERROR_KINDS,
    SAPO_ERROR_KINDS,
    AGODA_ERROR_KINDS,
    EXPEDIA_ERROR_KINDS,
    TRIP_ERROR_KINDS,
    TRAVELOKA_ERROR_KINDS,
    BOOKING_ERROR_KINDS,
    MISA_ERROR_KINDS,
    DYNAMICS365_ERROR_KINDS,
]

/**
 * The platform area of the API: every platform capability, registered once and app-wide. A composition group holds
 * one area's module list and nothing else (no logic, no environment read); `app.module.ts` spreads it into its
 * imports.
 */
export const platformModules = (options: ApiOptions): Array<DynamicModule> => [
    ClockModule.register({ isGlobal: true }),
    RetryModule.register({ isGlobal: true }),
    IdsModule.register({ isGlobal: true }),
    LoggingModule.register({ isGlobal: true, ...options.logging }),
    MonitorModule.register({ isGlobal: true, ...options.monitor, correlationId: currentCorrelationId, logger: LOGGER }),
    HttpModule.register({ isGlobal: true, ...options.http }),
    I18nModule.register({
        isGlobal: true,
        bundles: [
            HTTP_MESSAGES,
            ERRORS_MESSAGES,
            HTTP_SECURITY_MESSAGES,
            IDENTITY_MESSAGES,
            SIMULATION_MESSAGES,
            ...VENDOR_MESSAGES,
            SIGNUP_ACCESS_MESSAGES,
            ACCESS_KEYS_MESSAGES,
            SCENARIOS_MESSAGES,
            MCP_MESSAGES,
        ],
    }),
    ErrorsModule.register({
        isGlobal: true,
        kinds: [
            HTTP_ERROR_KINDS,
            CONFIG_ERROR_KINDS,
            DATABASE_ERROR_KINDS,
            HTTP_SECURITY_ERROR_KINDS,
            IDENTITY_ERROR_KINDS,
            PASSPORT_ERROR_KINDS,
            SIMULATION_ERROR_KINDS,
            ...VENDOR_ERROR_KINDS,
            SIGNUP_ACCESS_ERROR_KINDS,
            ACCESS_KEYS_ERROR_KINDS,
            SCENARIOS_ERROR_KINDS,
            MCP_ERROR_KINDS,
        ],
    }),
    CqrsModule.register({ isGlobal: true }),
    HttpSecurityModule.register({ isGlobal: true, ...options.httpSecurity }),
    DatabaseModule.register({
        isGlobal: true,
        connections: [{ ...options.database, entities: CORE_ENTITIES }],
    }),
    RealtimeModule.register({ isGlobal: true, ...options.realtime }),
    SimActivityModule.register({ isGlobal: true }),
    SimulationModule.register({
        isGlobal: true,
        ...options.simulation,
        vendors: VENDORS,
    }),
]
