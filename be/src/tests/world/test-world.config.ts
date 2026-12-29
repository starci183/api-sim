import type { INestApplication } from "@nestjs/common"
import { generateTestKeyPair } from "@starci/auth/testing"
import {
    defineTestWorld,
    type DefinedTestWorld,
    type PostgresConnectionDeclaration,
    type PostgresStack,
    type RegisterableModule,
    type StacksDeclaration,
} from "@starci/test-world"
import { actionBodyParser } from "@modules/platform/simulation"
import { applyHttpSecurity } from "@modules/platform/http-security"
import { EnvSource } from "@modules/platform/config"
import { CORE_ENTITIES } from "@modules/platform/database/entities"
import { AppModule } from "../../../apps/api/src/app.module"
import { readApiEnv } from "../../../apps/api/src/api.env"
import type { ApiOptions } from "../../../apps/api/src/api.options"
import { migrateCore } from "./migrate.sql"

/** The origin the screens would be served from; the links of the sign-up mails open its pages. */
const WEB_ORIGIN = "http://web.e2e.test"

/** What `main.ts` adds to the app between its creation and its listen. */
const configure = (app: INestApplication, options: ApiOptions): void => {
    applyHttpSecurity(app, options.httpSecurity, { trustProxy: 1 })
    app.use(actionBodyParser())
}

/** The one database of the app, under the name `world.db` reads it by. */
interface CoreConnection extends PostgresConnectionDeclaration {
    readonly name: "core"
}

/** Postgres with that one database. */
interface CorePostgres extends PostgresStack {
    readonly connections: ReadonlyArray<CoreConnection>
}

/** The services of the stack the world runs. */
interface ApiSimStacks extends StacksDeclaration {
    readonly postgresql: CorePostgres
}

/** The one app a spec boots. */
interface ApiSimApps extends Readonly<Record<string, RegisterableModule<never>>> {
    readonly api: typeof AppModule
}

/** No fake and no sibling service: the simulator stands in for its providers itself. */
type ApiSimWorld = DefinedTestWorld<ApiSimApps, Record<string, never>, Record<string, never>, ApiSimStacks>

const world: ApiSimWorld = defineTestWorld({
    stack: ".starcistacks/dev",
    stacks: {
        postgresql: { connections: [{ name: "core", entities: CORE_ENTITIES }] },
        minio: { buckets: ["app"] },
        mail: {},
    },
    apps: {
        api: {
            module: AppModule,
            rawBody: true,
            configure,
            options: (w) =>
                readApiEnv(
                    new EnvSource({
                        PORT: String(w.apps.api.port),
                        CORE_DB_URL: w.db.core.url,
                        CORE_DB_SCHEMA: "public",
                        HTTP_SECURITY_ALLOWED_ORIGINS: WEB_ORIGIN,
                        AUTH_JWT_ISSUER: w.apps.api.url,
                        AUTH_JWT_PRIVATE_KEY: generateTestKeyPair().privateKey,
                        AUTH_WEB_ORIGIN: WEB_ORIGIN,
                        MAIL_HOST: w.mail.host,
                        MAIL_PORT: String(w.mail.port),
                        MAIL_SECURITY: "none",
                        MAIL_FROM: "no-reply@e2e.test",
                        MAIL_FROM_NAME: "api-sim",
                        STORAGE_ENDPOINT: w.minio.endpoint,
                        STORAGE_REGION: "us-east-1",
                        STORAGE_BUCKET: w.minio.bucket("app"),
                        STORAGE_ACCESS_KEY_ID: w.minio.accessKey,
                        STORAGE_SECRET_ACCESS_KEY: w.minio.secretKey,
                        SIM_VENDOR_BASE_PORT: "0",
                        SIM_DATA_DIR: w.directory("simulator"),
                    }),
                ),
        },
    },
    migrate: { module: migrateCore, options: (w) => ({ url: w.db.core.url }) },
})

export const useTestWorld: typeof world.useTestWorld = world.useTestWorld
export const useSandbox: typeof world.useSandbox = world.useSandbox
