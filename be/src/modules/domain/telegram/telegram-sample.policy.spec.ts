import { Test } from "@nestjs/testing"
import {
    createSimulationHarness,
    simulationProviders,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { sampleBot, valueAt } from "@tests/fixtures/builders/telegram.builder"
import { ControlSetupService } from "@modules/platform/simulation"
import { TELEGRAM_VENDOR } from "./telegram-vendor.policy"

const SUBJECT: unique symbol = Symbol("telegram.sample.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TELEGRAM_VENDOR }, ...simulationProviders(TELEGRAM_VENDOR)],
    }).compile()
    const sim = await createSimulationHarness(moduleRef, moduleRef.get<typeof TELEGRAM_VENDOR>(SUBJECT))
    const disconnect = () => moduleRef.get(ControlSetupService).app("telegram", { webhookUrl: "" })
    return { sim, disconnect }
}

const CONNECTED = { code: "TELEGRAM_APP_CONNECTED" }

afterEach(stopSimulations)

describe("the sample answer at Telegram", () => {
    it("writes as the bot with its buttons, and stops the button that waits", async () => {
        const { sim, disconnect } = await build()
        await disconnect()

        const asked = await sim.act("sample-answer", { profileId: "p-an", text: "Choose", buttons: ["One", "Two"] })
        const messageId = String(valueAt(asked.result, "messageId"))
        await sim.act("press", { buttonId: `${messageId}.0.0`, profileId: "p-an" })
        const waiting = valueAt(sampleBot(sim), "callbacks", -1, "answeredAt")
        await sim.act("sample-answer", { profileId: "p-an", text: "Done" })

        expect(asked.deliveryIds).toEqual([])
        expect(valueAt(sampleBot(sim), "chats", 0, "messages", -1, "isSample")).toBe(true)
        expect(waiting).toBeNull()
        expect(valueAt(sampleBot(sim), "callbacks", -1, "answeredAt")).toBe(sim.clock.now().toISOString())
        expect(sim.received).toEqual([])
        await sim.close()
    })

    it("is refused while an app is connected, and to a person whom the bot cannot write to", async () => {
        const { sim, disconnect } = await build()

        await expect(sim.act("sample-answer", { profileId: "p-an", text: "Hello" })).rejects.toMatchObject(CONNECTED)
        await disconnect()
        await expect(sim.act("sample-answer", { profileId: "p-em", text: "Hello" })).rejects.toMatchObject({
            code: "TELEGRAM_NOT_STARTED",
        })
        await sim.act("block", { profileId: "p-an", isBlocked: true })
        await expect(sim.act("sample-answer", { profileId: "p-an", text: "Hello" })).rejects.toMatchObject({
            code: "TELEGRAM_BOT_AWAY",
        })
        await sim.close()
    })
})
