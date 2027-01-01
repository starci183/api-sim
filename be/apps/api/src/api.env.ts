import { parseMonitorConfig } from "@starci/monitor"
import { type EnvSource, parseServerConfig } from "@modules/platform/config"
import { parseDatabaseConfig } from "@modules/platform/database"
import { parseHttpConfig } from "@modules/platform/http"
import { parseHttpSecurityConfig } from "@modules/platform/http-security"
import { parseLoggingConfig } from "@modules/platform/logging"
import { parseRealtimeConfig } from "@modules/platform/realtime"
import { parseSignupAccessConfig } from "@modules/domain/signup-access"
import { parsePassportConfig } from "@modules/integrations/passport"
import { parseObjectStorageConfig } from "@modules/integrations/object-storage"
import { defaultDataDir, parseSimulationConfig } from "@modules/platform/simulation"
import type { ApiOptions } from "./api.options"
import { VERSION } from "./openapi"

/** The API environment values required before composition. */
export interface ApiEnv {
    /** The HTTP listener. */
    readonly server: ReturnType<typeof parseServerConfig>
    /** Where log lines go besides stdout and stderr: Loki when LOKI_URL is declared. */
    readonly logging: ReturnType<typeof parseLoggingConfig>
    /** Who this program is to its monitor, and which parts of it run: each is off without its setting. */
    readonly monitor: ReturnType<typeof parseMonitorConfig>
    /** The origin allowlist and rate limits. */
    readonly httpSecurity: ReturnType<typeof parseHttpSecurityConfig>
    /** What the outbound HTTP client trusts beyond Node's bundled certificate authorities. */
    readonly http: ReturnType<typeof parseHttpConfig>
    /** The least-privilege PostgreSQL connection to the app's own database. */
    readonly database: ReturnType<typeof parseDatabaseConfig>
    /** Google OAuth, the app's own access tokens and the refresh cookie. */
    readonly passport: ReturnType<typeof parsePassportConfig>
    /** Who may create an account: AUTH_SIGNUP_ALLOWED. */
    readonly signupAccess: ReturnType<typeof parseSignupAccessConfig>
    /** The hub that carries a push to the clients, on every replica: the `REALTIME_*` keys. */
    readonly realtime: ReturnType<typeof parseRealtimeConfig>
    /** S3-compatible object storage. */
    readonly objectStorage: ReturnType<typeof parseObjectStorageConfig>
    /** The engine's settings, from the `SIM_*` keys. */
    readonly simulation: ApiOptions["simulation"]
}

/** Reads the API environment; missing or invalid values fail boot, and secrets use `_FILE` first. */
export const readApiEnv = (env: EnvSource): ApiEnv => ({
    server: parseServerConfig(env),
    logging: parseLoggingConfig(env, "api"),
    monitor: parseMonitorConfig(env, { app: "api-sim" }),
    httpSecurity: parseHttpSecurityConfig(env),
    http: parseHttpConfig(env),
    database: parseDatabaseConfig(env, "core"),
    passport: parsePassportConfig(env),
    signupAccess: parseSignupAccessConfig(env),
    realtime: parseRealtimeConfig(env),
    objectStorage: parseObjectStorageConfig(env),
    simulation: { ...parseSimulationConfig(env, defaultDataDir(__dirname)), version: VERSION },
})
