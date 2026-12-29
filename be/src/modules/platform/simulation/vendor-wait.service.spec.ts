import { Test } from "@nestjs/testing"
import { mock } from "@starci/jest-preset"
import { TIMER, type Timer } from "@modules/platform/retry"
import { VendorWaitsService } from "./vendor-wait.service"

const build = async () => {
    const timer = mock<Timer>()
    const cancel = jest.fn()
    timer.schedule.mockReturnValue(cancel)
    const moduleRef = await Test.createTestingModule({
        providers: [VendorWaitsService, { provide: TIMER, useValue: timer }],
    }).compile()
    return { waits: moduleRef.get(VendorWaitsService), timer, cancel }
}

describe("VendorWaitsService", () => {
    it("goes on when its own vendor is woken, and gives its timer back", async () => {
        const { waits, timer, cancel } = await build()
        const first = waits.wait("a", 50)
        const second = waits.wait("b", 60)

        waits.wake("a")
        await expect(first).resolves.toBe(true)
        expect(cancel).toHaveBeenCalledTimes(1)

        timer.schedule.mock.calls[1]?.[0]()
        await expect(second).resolves.toBe(false)
        expect(timer.schedule.mock.calls.map(([, delay]) => delay)).toEqual([50, 60])
    })

    it("ends every wait when the app stops, and holds none after", async () => {
        const { waits, timer } = await build()
        const open = waits.wait("a", 50)

        waits.onModuleDestroy()

        await expect(open).resolves.toBe(false)
        await expect(waits.wait("a", 50)).resolves.toBe(false)
        expect(timer.schedule).toHaveBeenCalledTimes(1)
    })
})
