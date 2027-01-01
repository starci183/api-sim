import { Injectable, type OnModuleDestroy } from "@nestjs/common"
import { InjectClock, type Clock } from "@modules/platform/clock"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { eachInOrder } from "@modules/platform/primitives"
import { InjectTimer, type CancelTimer, type Timer } from "@modules/platform/retry"
import { SimulationLogEvent } from "./simulation.log-events"

/** Work queued on the simulated clock. */
export type ScheduledWork = () => void | Promise<void>

interface Job {
    readonly at: number
    readonly owner: string
    readonly work: ScheduledWork
    cancel: CancelTimer
}

@Injectable()
/** Real time plus an offset that only moves forward (until a reset). Queued work runs when its time comes or is moved past. */
export class SimulatedClockService implements OnModuleDestroy {
    private offset = 0
    private issued = 0
    private readonly jobs = new Map<number, Job>()

    constructor(
        @InjectClock() private readonly clock: Clock,
        @InjectTimer() private readonly timer: Timer,
        @InjectLogger() private readonly logger: Logger,
    ) {}

    /** The simulated time. */
    now(): Date {
        return new Date(this.clock.now().getTime() + this.offset)
    }

    /** The real time, which moving the clock never changes. */
    realNow(): Date {
        return this.clock.now()
    }

    /** How far the clock was moved. */
    offsetMs(): number {
        return this.offset
    }

    /** Runs `work` once the simulated clock has moved `delayMs`; the answer is the id `cancel` takes. */
    schedule(delayMs: number, work: ScheduledWork, owner: string): number {
        this.issued += 1
        const id = this.issued
        const job: Job = { at: this.now().getTime() + delayMs, owner, work, cancel: () => undefined }
        this.jobs.set(id, job)
        this.arm(id, job)
        return id
    }

    /** Drops one piece of queued work; an id that already ran is ignored. */
    cancel(id: number): void {
        this.jobs.get(id)?.cancel()
        this.jobs.delete(id)
    }

    /** Moves the clock forward and runs, in order, what became due; answers when that work is done. */
    async forward(ms: number): Promise<void> {
        this.offset += Math.max(0, ms)
        const now = this.now().getTime()
        const due = [...this.jobs.entries()]
            .filter(([, job]) => job.at <= now)
            .sort(([leftId, left], [rightId, right]) => left.at - right.at || leftId - rightId)
        await eachInOrder(due, async ([id, job]) => {
            job.cancel()
            await this.fire(id)
        })
        this.rearm()
    }

    /** Back to the real time; queued work keeps its simulated time. */
    reset(): void {
        this.offset = 0
        this.rearm()
    }

    /** Drops the queued work of one owner, or all of it. */
    drop(owner?: string): void {
        this.dropWhere((each) => owner === undefined || each === owner)
    }

    /** Drops the queued work of everybody but these owners. */
    dropOthers(kept: ReadonlySet<string>): void {
        this.dropWhere((each) => !kept.has(each))
    }

    private dropWhere(isDropped: (owner: string) => boolean): void {
        for (const [id, job] of this.jobs) {
            if (!isDropped(job.owner)) continue
            job.cancel()
            this.jobs.delete(id)
        }
    }

    /** Cancels all queued work, so no timer outlives the app. */
    onModuleDestroy(): void {
        this.drop()
    }

    private arm(id: number, job: Job): void {
        job.cancel = this.timer.schedule(
            () => {
                void this.fire(id)
            },
            Math.max(0, job.at - this.now().getTime()),
        )
    }

    private rearm(): void {
        for (const [id, job] of this.jobs) {
            job.cancel()
            this.arm(id, job)
        }
    }

    private async fire(id: number): Promise<void> {
        const job = this.jobs.get(id)
        if (!job) return
        this.jobs.delete(id)
        try {
            await job.work()
        } catch (error) {
            this.logger.error(SimulationLogEvent.ScheduledFailed, error, { owner: job.owner })
        }
    }
}
