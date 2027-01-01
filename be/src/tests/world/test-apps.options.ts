import { mkdtempSync } from "node:fs"
import { join } from "node:path"
import type { DynamicModule } from "@nestjs/common"
import { generateTestKeyPair } from "@starci/auth/testing"
import type { WorldWiring } from "@starci/test-world"
import { passportKit } from "@modules/integrations/passport"
import { EnvSource } from "@modules/platform/config"
import { readApiEnv } from "../../../apps/api/src/api.env"
import type { ApiOptions } from "../../../apps/api/src/api.options"
import { domainModules } from "../../../apps/api/src/compose/domain"
import { integrationModules } from "../../../apps/api/src/compose/integrations"
import { platformModules } from "../../../apps/api/src/compose/platform"

/** The origin the screens would be served from. */
const WEB_ORIGIN = "http://web.e2e.test"

/** The one address that may sign up at the api of `invitedOptions`. */
export const INVITED = "invited@e2e.test"

/** The addresses that may come in where a spec resolves the capabilities without an app: enough to hold the list against both kinds of sign-in. */
export const LISTED: ReadonlyArray<string> = ["victim@e2e.test", "half@e2e.test", "keys@e2e.test"]

/** An empty folder for the simulator's data at each boot: the run's folder outlives a spec file, and the next one would read its shops. */
const freshDataDir = (w: WorldWiring, app: string): string =>
    mkdtempSync(join(w.directory(`simulator-${app}`), "boot-"))

/** The settings of one api over the services of the run; a spec that boots no app gives the place its address would have. */
const optionsOf = (w: WorldWiring, app: string, signupAllowed: string, operators = "everyone"): ApiOptions => {
    const { url, port } = w.apps[app] ?? { url: `http://${app}.e2e.test`, port: 0 }
    return readApiEnv(
        new EnvSource({
            PORT: String(port),
            CORE_DB_URL: w.db.core?.url ?? "",
            CORE_DB_SCHEMA: "public",
            HTTP_SECURITY_ALLOWED_ORIGINS: WEB_ORIGIN,
            AUTH_JWT_ISSUER: url,
            AUTH_JWT_PRIVATE_KEY: generateTestKeyPair().privateKey,
            AUTH_WEB_ORIGIN: WEB_ORIGIN,
            AUTH_SIGNUP_ALLOWED: signupAllowed,
            REALTIME_REDIS_URL: `redis://${w.redis.host}:${w.redis.port}`,
            REALTIME_REDIS_DB: String(w.redis.db),
            STORAGE_ENDPOINT: w.minio.endpoint,
            STORAGE_REGION: "us-east-1",
            STORAGE_BUCKET: w.minio.bucket("app"),
            STORAGE_ACCESS_KEY_ID: w.minio.accessKey,
            STORAGE_SECRET_ACCESS_KEY: w.minio.secretKey,
            SIM_VENDOR_BASE_PORT: "0",
            SIM_OPERATORS: operators,
            SIM_DATA_DIR: freshDataDir(w, app),
        }),
    )
}

/** The api of a shared installation: anybody may sign up, and everybody has the same shops. */
export const apiOptions = (w: WorldWiring): ApiOptions => optionsOf(w, "api", "")
/** A second copy of the api on the same Redis and database, as a second replica runs. */
export const replicaOptions = (w: WorldWiring): ApiOptions => optionsOf(w, "replica", "")
/** The api as the public server runs it: each person has shops of their own. */
export const personalOptions = (w: WorldWiring): ApiOptions => optionsOf(w, "personal", "", "")
/** The api whose sign-up is kept to a list. */
export const invitedOptions = (w: WorldWiring): ApiOptions => optionsOf(w, "invited", INVITED)

/** The platform and the capabilities as the api composes them, without its doors and with sign-up kept to `LISTED`: what a spec of a capability resolves from. */
export const capabilitiesOfApi = (w: WorldWiring): ReadonlyArray<DynamicModule> => {
    const options = optionsOf(w, "api", LISTED.join(","))
    return [
        ...platformModules(options),
        ...integrationModules(options),
        ...domainModules(passportKit(options.passport).verify, options.signupAccess, false),
    ]
}
