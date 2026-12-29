import { Injectable, type OnModuleDestroy } from "@nestjs/common"
import { InjectTimer, type Timer } from "@modules/platform/retry"

/** One call that is held open. */
interface Waiting {
    readonly owner: string
    readonly end: (isWoken: boolean) => void
}

@Injectable()
/** Calls of the app that a vendor holds open until something happens, such as a long poll. They wait in real time. */
export class VendorWaitsService implements OnModuleDestroy {
    private readonly waiting = new Set<Waiting>()
    private isClosed = false

    constructor(@InjectTimer() private readonly timer: Timer) {}

    /** True once `wake` was called for this owner, a connection of a vendor, false when the time was up or the app stops. */
    wait(owner: string, timeoutMs: number): Promise<boolean> {
        if (this.isClosed) return Promise.resolve(false)
        return new Promise((resolve) => {
            const cancel = this.timer.schedule(() => entry.end(false), timeoutMs)
            const entry: Waiting = {
                owner,
                end: (isWoken) => {
                    cancel()
                    this.waiting.delete(entry)
                    resolve(isWoken)
                },
            }
            this.waiting.add(entry)
        })
    }

    /** Lets every waiting call of one owner go on. */
    wake(owner: string): void {
        for (const entry of this.waiting) if (entry.owner === owner) entry.end(true)
    }

    /** Ends every wait, so no open call holds the shutdown up. */
    onModuleDestroy(): void {
        this.isClosed = true
        for (const entry of this.waiting) entry.end(false)
    }
}
