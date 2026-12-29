import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { zaloUserId } from "./zalo-secret.policy"
import { ZALO_VENDOR } from "./zalo-vendor.policy"

const SUBJECT: unique symbol = Symbol("zalo.chat.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => ZALO_VENDOR }, ...simulationProviders(ZALO_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof ZALO_VENDOR>(SUBJECT))
}

/** One member of an answer. */
const at = (value: unknown, ...names: ReadonlyArray<string | number>): unknown =>
    names.reduce<unknown>((found, name) => {
        if (Array.isArray(found)) return found[Number(name)]
        return isRecord(found) ? found[String(name)] : undefined
    }, value)

afterEach(stopSimulations)

describe("the chat of a profile", () => {
    it("is opened the first time it is used and found after that", async () => {
        const sim = await build()

        await sim.act("follow", { profileId: "p-binh", following: false })
        const opened = structuredClone(at(sim.state, "conversations", 1))
        await sim.act("follow", { profileId: "p-binh", following: false })

        expect(opened).toEqual({
            profileId: "p-binh",
            userId: zaloUserId("oa", "p-binh", "tiem-mau"),
            following: false,
            lastCustomerAt: null,
            messages: [],
        })
        expect(at(sim.state, "conversations")).toHaveLength(2)
        await sim.close()
    })

    it("adds a message at its end, with its id, time and notice", async () => {
        const sim = await build()

        const { result, deliveryIds } = await sim.act("messages", { profileId: "p-an", text: "hi" })

        expect(result).toMatchObject({
            at: "2026-01-15T03:00:00.000Z",
            seenAt: null,
            deliveryId: deliveryIds[0],
        })
        expect(at(sim.state, "conversations", 0, "messages", 1)).toEqual(result)
        expect(at(result, "id")).toMatch(/^[0-9a-f]{20}$/)
        await sim.close()
    })

    it("keeps a message without a notice when the app has no webhook address", async () => {
        const sim = await build()
        Object.assign(Object(sim.settings), { webhookUrl: "" })

        const { result, deliveryIds } = await sim.act("messages", { profileId: "p-an", text: "hi" })

        expect([at(result, "deliveryId"), deliveryIds]).toEqual([null, []])
        await sim.close()
    })
})
