import type { MessageEvent } from "@nestjs/common"
import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import { of } from "rxjs"
import type { Principal } from "@modules/platform/cqrs"
import { REALTIME_HUB, type RealtimeHub } from "@modules/platform/realtime"
import { SimActivityController } from "./sim-activity.controller"

const principal: Principal = { id: "u-1", role: "authenticated", sessionId: "s-1" }
const frames = of<MessageEvent>({ id: "run.4", data: { type: "clock" } })

const build = async () => {
    const hub = mock<RealtimeHub>()
    hub.stream.mockReturnValue(frames)
    const moduleRef = await Test.createTestingModule({
        controllers: [SimActivityController],
        providers: [{ provide: REALTIME_HUB, useValue: hub }],
    }).compile()
    return { hub, controller: moduleRef.get(SimActivityController) }
}

describe("SimActivityController", () => {
    it("follows the part of one shop alone when it is asked for", async () => {
        const { hub, controller } = await build()

        controller.stream(principal, { only: "tiem-mau" })

        expect(hub.stream.mock.calls[0]?.[0].part?.id).toBe("tiem-mau")
    })

    it("follows the topic of the caller alone, from the id the client got last", async () => {
        const { hub, controller } = await build()

        const answer = controller.stream(principal, {}, "run.3")

        expect(answer).toBe(frames)
        expect(hub.stream.mock.calls).toEqual([[{ channel: "sim-activity", owner: "u-1" }, { after: "run.3" }]])
    })
})
