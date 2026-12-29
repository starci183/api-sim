import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { isRecord } from "@modules/platform/primitives"
import type { MetaState } from "./meta.contracts"
import { META_VENDOR } from "./vendor.policy"

const SUBJECT: unique symbol = Symbol("meta.instagram.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const start = async (): Promise<SimulationHarness> => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => META_VENDOR }, ...simulationProviders(META_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof META_VENDOR>(SUBJECT))
}

const isState = (value: unknown): boolean => isRecord(value) && Array.isArray(value.pages)

const assertState: (value: unknown) => asserts value is MetaState = (value) => {
    expect(isState(value)).toBe(true)
}

afterEach(stopSimulations)

describe("instagram", () => {
    let sim: SimulationHarness

    beforeEach(async () => {
        sim = await start()
    })
    const state = (): MetaState => {
        const value: unknown = sim.state
        assertState(value)
        return value
    }
    const token = (): string => sim.settings.values.pageToken ?? ""

    it("publishes a container once, a carousel with every child", async () => {
        const ig = "17840000000000001"
        const post = (path: string, form: Record<string, string>) =>
            sim.call("POST", path, { form: { access_token: token(), ...form } })
        await post(`/${ig}/media`, { image_url: "http://example.test/a.png" })
        await post(`/${ig}/media`, { image_url: "http://example.test/b.png" })
        const children = state()
            .containers.map((one) => one.id)
            .join(",")
        await post(`/${ig}/media`, { media_type: "CAROUSEL", children, caption: "c" })
        const carousel = state().containers.at(-1)?.id ?? ""
        expect((await post(`/${ig}/media_publish`, { creation_id: carousel })).status).toBe(200)
        expect(state().posts[0]?.attachments).toHaveLength(2)
        expect((await post(`/${ig}/media_publish`, { creation_id: carousel })).status).toBe(400)
    })
})
