import { Test } from "@nestjs/testing"
import { sampleChats, telegramContext, valueAt } from "@tests/fixtures/builders/telegram.builder"
import { changeStatus, noteMembership } from "./telegram-status.policy"

const SUBJECT: unique symbol = Symbol("telegram.status.policy")

/** What is under test. */
interface Subject {
    readonly changeStatus: typeof changeStatus
    readonly noteMembership: typeof noteMembership
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { changeStatus, noteMembership } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

describe("what the bot is in a chat", () => {
    it("changes once, with both statuses in the update", async () => {
        const subject = await build()
        const context = telegramContext()
        const { group } = sampleChats(context)

        expect(subject.changeStatus(context, group, "p-an", "member")).toBeNull()
        expect(context.state.updates).toEqual([])
        subject.changeStatus(context, group, "p-an", "left")

        const { payload } = context.state.updates[0] ?? {}
        expect(valueAt(payload, "my_chat_member", "old_chat_member", "status")).toBe("member")
        expect(valueAt(payload, "my_chat_member", "new_chat_member", "status")).toBe("left")
    })

    it("stands in the group as a line, which the bot reads only when it came", async () => {
        const subject = await build()
        const context = telegramContext()
        const { group } = sampleChats(context)

        subject.noteMembership(context, group, "p-an")
        group.botStatus = "left"
        subject.noteMembership(context, group, "p-an")

        expect(group.messages.slice(-2).map(({ service, isSeen }) => [service, isSeen])).toEqual([
            ["bot-added", true],
            ["bot-removed", false],
        ])
        expect(context.state.updates).toHaveLength(1)
    })
})
