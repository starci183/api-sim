import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import { REALTIME_HUB, type RealtimeHub } from "@modules/platform/realtime"
import { simActivityTopic } from "./sim-activity.policy"
import { SimActivityService } from "./sim-activity.service"

describe("SimActivityService", () => {
    it("sends a frame on the very channel the topic of an account listens to", async () => {
        const hub = mock<RealtimeHub>()
        const moduleRef = await Test.createTestingModule({
            providers: [SimActivityService, { provide: REALTIME_HUB, useValue: hub }],
        }).compile()

        moduleRef.get(SimActivityService).publish({ type: "clock", vendor: "", shop: "" })

        const { channel, owner } = simActivityTopic("u-1")
        expect(hub.publishToAll.mock.calls).toEqual([
            [channel, { type: "clock", vendor: "", shop: "" }, { reach: "every" }],
        ])
        expect(owner).toBe("u-1")
    })
})
