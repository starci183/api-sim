import { REALTIME_REDIS } from "@modules/platform/realtime"
import { Secret } from "@modules/platform/config"
import { dataSourceToken } from "@modules/platform/database"
import { ACCESS_TOKEN_VERIFIER } from "@modules/domain/identity"
import { OWN_TOKEN_VERIFIER } from "@modules/integrations/passport"
import { OBJECT_STORAGE } from "@modules/integrations/object-storage"

/** One token the proof replaces, and its double. */
export interface WiringOverride {
    /** The injection token replaced. */
    readonly token: unknown
    /** The double bound to it. */
    readonly value: unknown
}

/** What a wiring proof hands the compiled root: public options and the infrastructure doubles. */
export interface WiringProof {
    readonly options: Readonly<Record<string, unknown>>
    readonly overrides: ReadonlyArray<WiringOverride>
}

/** Compiles the real API root with public configuration and explicit infrastructure doubles. */
export const buildWiringProof = (): WiringProof => ({
    options: {
        server: { port: 3000 },
        httpSecurity: {
            allowedOrigins: ["https://fixture.example"],
            rateLimit: { windowMs: 60000, defaultLimit: 100, strictLimit: 10 },
            webhooks: {},
        },
        http: {},
        monitor: { app: "fixture", env: "test", version: "unversioned", commit: "unknown" },
        database: {
            name: "core",
            provider: "postgres",
            url: new Secret("postgresql://core_app@127.0.0.1:5432/postgres"),
            schema: "public",
        },
        passport: {
            issuer: "https://api.fixture.example",
            audience: "fixture",
            keys: [{ privateKey: new Secret("fixture-only"), keyId: "k1" }],
            accessTtlSeconds: 900,
            refreshTtlSeconds: 2592000,
            bcryptCost: 4,
            returnOrigin: "https://app.fixture.example",
            providers: [],
            cookie: { name: "refresh_token" },
            budget: { loginAttempts: 10, resetAttempts: 5, windowMs: 900000 },
        },
        signupAccess: {},
        realtime: { hub: "redis", url: new Secret("redis://redis.fixture.example:6379"), db: 0, prefix: "fixture" },
        objectStorage: {
            endpoint: "https://storage.fixture.example",
            region: "us-east-1",
            bucket: "fixture",
            accessKeyId: new Secret("fixture-only"),
            secretAccessKey: new Secret("fixture-only"),
            defaultExpiresIn: 300,
        },
        // Port 0 gives each vendor a free port, and no state is written.
        simulation: {
            listen: "127.0.0.1",
            publicHost: "127.0.0.1",
            vendorBasePort: 0,
            dataDir: null,
            uiOrigin: "https://app.fixture.example",
            operators: "everyone",
            webhookHosts: [],
            version: "0.0.0",
            slowDelayMs: 0,
            saveDelayMs: 0,
        },
    },
    overrides: [
        // The database module reads the pool of the driver to guard it; a double without a pool is left alone.
        { token: dataSourceToken("core"), value: { driver: {}, manager: {} } },
        { token: OBJECT_STORAGE, value: {} },
        // The connections of the Redis hub open when they are built; a double listens and closes without a server.
        { token: REALTIME_REDIS, value: { listen: () => undefined, close: () => Promise.resolve() } },
        { token: OWN_TOKEN_VERIFIER, value: () => ({ ok: false }) },
        { token: ACCESS_TOKEN_VERIFIER, value: () => ({ ok: false }) },
    ],
})
