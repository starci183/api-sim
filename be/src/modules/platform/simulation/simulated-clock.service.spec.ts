import { SimulationError, SimulationErrorCode } from "./errors/simulation.error"
import { Test } from "@nestjs/testing"
import { FakeClock, mock } from "@starci/jest-preset"
import { CLOCK } from "@modules/platform/clock"
import { LOGGER, type Logger } from "@modules/platform/logging"
import { TIMER, type Timer } from "@modules/platform/retry"
import { SimulatedClockService } from "./simulated-clock.service"

const build = async () => {
    const clock = new FakeClock("2026-01-01T00:00:00.000Z")
    const timer = mock<Timer>()
    const logger = mock<Logger>()
    const cancel = jest.fn()
    timer.schedule.mockReturnValue(cancel)
    const moduleRef = await Test.createTestingModule({
        providers: [
            SimulatedClockService,
            { provide: CLOCK, useValue: clock },
            { provide: TIMER, useValue: timer },
            { provide: LOGGER, useValue: logger },
        ],
    }).compile()
    return { subject: moduleRef.get(SimulatedClockService), clock, timer, logger, cancel }
}

describe("SimulatedClock", () => {
    it("adds the offset to the real time and drops it on reset", async () => {
        const { subject, clock } = await build()

        await subject.forward(60_000)
        clock.advance(1000)

        expect(subject.now().toISOString()).toBe("2026-01-01T00:01:01.000Z")
        expect(subject.offsetMs()).toBe(60_000)
        await subject.forward(-5000)
        expect(subject.offsetMs()).toBe(60_000)
        subject.reset()
        expect(subject.now().toISOString()).toBe("2026-01-01T00:00:01.000Z")
    })

    it("runs what a move made due, earliest first, once, and leaves the rest queued", async () => {
        const { subject } = await build()
        const ran: Array<string> = []
        subject.schedule(2000, () => void ran.push("second"), "a")
        subject.schedule(1000, () => void ran.push("first"), "a")
        subject.schedule(9000, () => void ran.push("later"), "a")

        await subject.forward(2000)
        await subject.forward(1)

        expect(ran).toEqual(["first", "second"])
    })

    it("arms a real timer with the delay left and runs the work when it expires", async () => {
        const { subject, timer } = await build()
        const ran: Array<string> = []

        subject.schedule(500, () => void ran.push("ran"), "a")
        timer.schedule.mock.calls[0]?.[0]()

        expect(timer.schedule).toHaveBeenCalledWith(expect.any(Function), 500)
        expect(ran).toEqual(["ran"])
    })

    it("drops the work of one owner and logs work that throws", async () => {
        const { subject, logger } = await build()
        const ran: Array<string> = []
        const failure = new SimulationError({ code: SimulationErrorCode.NotReady, params: {} })
        subject.schedule(1, () => void ran.push("dropped"), "gone")
        subject.schedule(1, () => Promise.reject(failure), "kept")

        subject.drop("gone")
        await subject.forward(1)

        expect(ran).toEqual([])
        expect(logger.error).toHaveBeenCalledWith("platform.simulation.clock.work_failed", failure, { owner: "kept" })
    })
})
