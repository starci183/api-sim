import { Test } from "@nestjs/testing"
import { telegramContext } from "@tests/fixtures/builders/telegram.builder"
import { dropOldUpdates, pushUpdate, recallUpdates, sendWaiting, settleUpdate } from "./telegram-update.policy"

const SUBJECT: unique symbol = Symbol("telegram.update.policy")

/** What is under test. */
interface Subject {
    readonly dropOldUpdates: typeof dropOldUpdates
    readonly pushUpdate: typeof pushUpdate
    readonly recallUpdates: typeof recallUpdates
    readonly sendWaiting: typeof sendWaiting
    readonly settleUpdate: typeof settleUpdate
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            { provide: SUBJECT, useValue: { dropOldUpdates, pushUpdate, recallUpdates, sendWaiting, settleUpdate } },
        ],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const webhook = (emit: () => string | null) => {
    const { settings } = telegramContext()
    return telegramContext({ settings: { ...settings, webhookUrl: "http://127.0.0.1:3000/hook" }, emit })
}

describe("the updates of a bot", () => {
    it("wait and wake the open calls when there is no webhook", async () => {
        const subject = await build()
        const wake = jest.fn()
        const context = telegramContext({ wake, emit: () => null })

        expect(subject.pushUpdate(context, "message", { a: 1 })).toEqual({ deliveryId: null, skipped: "queued" })

        expect(wake).toHaveBeenCalledTimes(1)
        expect(context.state.updates[0]?.payload).toEqual({ update_id: 1_768_446_000, message: { a: 1 } })
        expect(context.state.nextUpdateId).toBe(1_768_446_001)
    })

    it("go to the webhook once each, and again after they were called back", async () => {
        const subject = await build()
        const emit = jest.fn(() => "dlv_9")
        const context = webhook(emit)

        expect(subject.pushUpdate(context, "message", {})).toEqual({ deliveryId: "dlv_9", skipped: null })
        subject.sendWaiting(context)
        expect(emit).toHaveBeenCalledTimes(1)
        subject.recallUpdates(context)
        subject.sendWaiting(context)

        expect(emit).toHaveBeenCalledTimes(2)
        subject.settleUpdate(context, { update_id: 1_768_446_000 })
        expect(context.state.updates).toEqual([])
    })

    it("leave out what the bot did not name, and by default the kinds that must be named", async () => {
        const subject = await build()
        const context = telegramContext()

        expect(subject.pushUpdate(context, "chat_member", {}).skipped).toBe("filtered")
        context.state.webhook.allowedUpdates = ["message"]
        expect(subject.pushUpdate(context, "callback_query", {}).skipped).toBe("filtered")
        context.state.webhook.allowedUpdates = []
        expect(subject.pushUpdate(context, "callback_query", {}).skipped).toBe("queued")
    })

    it("are forgotten after a day", async () => {
        const subject = await build()
        const context = telegramContext()
        subject.pushUpdate(context, "message", {})

        subject.dropOldUpdates(context)
        expect(context.state.updates).toHaveLength(1)
        subject.dropOldUpdates({ ...context, now: () => new Date("2026-01-16T03:00:00.000Z") })

        expect(context.state.updates).toEqual([])
    })
})
