import { Test } from "@nestjs/testing"
import { firstOf, simulationVendorContext, telegramContext } from "@tests/fixtures/builders/telegram.builder"
import { actingBot, botContext, botOfToken, parcelOf } from "./telegram-bot.policy"

const SUBJECT: unique symbol = Symbol("telegram.bot.policy")

/** What is under test. */
interface Subject {
    readonly actingBot: typeof actingBot
    readonly botContext: typeof botContext
    readonly botOfToken: typeof botOfToken
    readonly parcelOf: typeof parcelOf
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { actingBot, botContext, botOfToken, parcelOf } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("the bots of the simulator", () => {
    it("are found by the token, and nobody by another or an empty one", async () => {
        const subject = await build()
        const context = simulationVendorContext()

        expect(subject.botOfToken(context, "7000000001:short")).toBe(context.state.bots[0])
        expect(subject.botOfToken(context, "7000000001:other")).toBeUndefined()
        expect(subject.botOfToken(context, "")).toBeUndefined()
        expect(subject.actingBot(context)).toBe(context.state.bots[0])
    })

    it("keep their own data, and a second bot sees nothing of the first", async () => {
        const subject = await build()
        const second = { ...telegramContext().state, id: "bot-2", chats: [] }
        const context = simulationVendorContext([telegramContext().state, second])

        expect(subject.botContext(context, second).state.chats).toEqual([])
        expect(context.state.bots[0]?.chats).toHaveLength(2)
    })

    it("name themselves on an update, and are found again after a reset", async () => {
        const subject = await build()
        const context = simulationVendorContext()
        const bot = firstOf(context.state.bots)
        const events: Array<unknown> = []
        const fresh = simulationVendorContext()
        const own = subject.botContext(
            {
                ...context,
                emit: ({ payload }) => {
                    events.push(payload)
                    return null
                },
                waitFor: (_timeout, resume) => Promise.resolve(resume(fresh, true)),
            },
            bot,
        )

        own.emit({ type: "message", payload: { update_id: 1 } })

        expect(subject.parcelOf(events[0])).toEqual({ botId: "bot-1", update: { update_id: 1 } })
        expect(subject.parcelOf("text")).toEqual({ botId: "", update: "text" })
        await expect(own.waitFor(1, ({ state }, isOver) => [state, isOver])).resolves.toEqual([
            fresh.state.bots[0],
            true,
        ])
    })
})
