import { Test } from "@nestjs/testing"
import { EnvSource } from "@modules/platform/config"
import { parseRealtimeConfig } from "./realtime-config.mapper"

const URL_KEY = "REALTIME_REDIS_URL"
const MAPPER: unique symbol = Symbol("realtime-config.mapper")

const build = async (): Promise<typeof parseRealtimeConfig> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: MAPPER, useValue: parseRealtimeConfig }],
    }).compile()
    return moduleRef.get<typeof parseRealtimeConfig>(MAPPER)
}

describe("parseRealtimeConfig", () => {
    it("is Redis when no hub is declared, with the defaults of a tunable", async () => {
        const parse = await build()
        const config = parse(new EnvSource({ [URL_KEY]: "redis://redis:6379" }))

        expect(config).toMatchObject({ hub: "redis", password: undefined, db: 0, prefix: "api-sim:realtime" })
        expect(config.hub === "redis" && config.url.reveal()).toBe("redis://redis:6379")
    })

    it("reads the password, database and prefix of the Redis hub", async () => {
        const parse = await build()
        const config = parse(
            new EnvSource({
                REALTIME_HUB: "redis",
                [URL_KEY]: "redis://redis:6379",
                REALTIME_REDIS_PASSWORD: "pw",
                REALTIME_REDIS_DB: "3",
                REALTIME_REDIS_PREFIX: "other",
            }),
        )

        expect(config).toMatchObject({ db: 3, prefix: "other" })
        expect(config.hub === "redis" && config.password?.reveal()).toBe("pw")
    })

    it("is the memory hub only where that is declared", async () => {
        const parse = await build()
        expect(parse(new EnvSource({ REALTIME_HUB: "memory" }))).toEqual({ hub: "memory" })
    })

    it("stops the boot when the Redis hub has no address, or the hub is unknown", async () => {
        const parse = await build()
        expect(() => parse(new EnvSource({}))).toThrow("CONFIG_KEY_MISSING")
        expect(() => parse(new EnvSource({ REALTIME_HUB: "kafka" }))).toThrow("CONFIG_KEY_INVALID")
    })
})
