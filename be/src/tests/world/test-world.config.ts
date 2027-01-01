import type { INestApplication } from "@nestjs/common"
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
import { CORE_ENTITIES } from "@modules/platform/database/entities"
import { AppModule } from "../../../apps/api/src/app.module"
import type { ApiOptions } from "../../../apps/api/src/api.options"
import { migrateCore } from "./migrate.sql"
import { apiOptions, capabilitiesOfApi, invitedOptions, personalOptions, replicaOptions } from "./test-apps.options"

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

/** The one app, open, with its sign-up kept to a list, and a second copy of the open one. */
interface ApiSimApps extends Readonly<Record<string, RegisterableModule<never>>> {
    readonly api: typeof AppModule
    readonly invited: typeof AppModule
    readonly replica: typeof AppModule
    readonly personal: typeof AppModule
}

/** No fake and no sibling service: the simulator stands in for its providers itself. */
type ApiSimWorld = DefinedTestWorld<ApiSimApps, Record<string, never>, Record<string, never>, ApiSimStacks>

const world: ApiSimWorld = defineTestWorld({
    stack: ".starcistacks/dev",
    stacks: {
        postgresql: { connections: [{ name: "core", entities: CORE_ENTITIES }] },
        minio: { buckets: ["app"] },
        redis: {},
    },
    apps: {
        api: {
            module: AppModule,
            rawBody: true,
            configure,
            options: apiOptions,
        },
        invited: {
            module: AppModule,
            rawBody: true,
            configure,
            options: invitedOptions,
        },
        replica: {
            module: AppModule,
            rawBody: true,
            configure,
            options: replicaOptions,
        },
        personal: {
            module: AppModule,
            rawBody: true,
            configure,
            options: personalOptions,
        },
    },
    modules: { base: capabilitiesOfApi },
    migrate: { module: migrateCore, options: (w) => ({ url: w.db.core.url }) },
})

export const useTestWorld: typeof world.useTestWorld = world.useTestWorld
export const useSandbox: typeof world.useSandbox = world.useSandbox
