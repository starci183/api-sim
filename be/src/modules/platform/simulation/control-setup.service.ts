import { simulationInputError } from "./simulation-input.mapper"
import { Injectable } from "@nestjs/common"
import { NORMAL_MODE } from "./mode.policy"
import { appChange, checkedValues } from "./setting-values.policy"
import { SimulatedClockService } from "./simulated-clock.service"
import type {
    SimulationErrorKind,
    SimulationMode,
    SimulationModeSetting,
    SimulationRetrySpeed,
    SimulationVendorView,
} from "./simulation.contracts"
import { ControlViewService } from "./control-view.service"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import type { ClockView, Done } from "./simulation-runtime.contracts"
import { VendorRegistryService } from "./vendor-registry.service"
import { WebhookAddressService } from "./webhook-address.service"

/** A change of the mode of one vendor. */
export interface ModeChange {
    /** The mode to set. */
    readonly mode: SimulationMode
    /** How many uses; absent keeps the mode until it is changed. */
    readonly times?: number
    /** For mode `error`: fail before (the default) or after the work. */
    readonly errorKind?: SimulationErrorKind
}

/** A move of the simulated clock. */
export interface ClockMove {
    /** How far to move the clock forward, in milliseconds; not together with `reset`. */
    readonly forwardMs?: number
    /** True returns to the real time; not together with `forwardMs`. */
    readonly reset?: boolean
}

@Injectable()
/** What the control API changes: app settings, mode, retry speed, the sample data and the clock. */
export class ControlSetupService {
    constructor(
        private readonly registry: VendorRegistryService,
        private readonly store: SimulationStoreService,
        private readonly clock: SimulatedClockService,
        private readonly address: WebhookAddressService,
        private readonly view: ControlViewService,
        private readonly log: SimulationLogService,
    ) {}

    /** Sets the webhook address (empty clears it) and settings; a refused address changes nothing. */
    async app(vendorId: string, input: unknown): Promise<SimulationVendorView> {
        const vendor = this.registry.get(vendorId)
        const change = appChange(input)
        const values = checkedValues(vendor.settings, change.values)
        const url = change.webhookUrl?.trim()
        if (url) {
            const allowed = await this.address.check(url)
            if (!allowed.ok) throw simulationInputError(allowed.sentence)
        }
        const record = this.store.vendor(vendorId)
        record.settings = {
            webhookUrl: url ?? record.settings.webhookUrl,
            values: { ...record.settings.values, ...values },
        }
        return this.changed(vendorId, `/_sim/app/${vendorId}`, change)
    }

    /**
     * Sets the mode. `expired` also breaks the tokens in use: a vendor whose app can refresh them is back to `normal`
     * at once and its handlers alone refuse the old ones; one without refresh stays expired until changed.
     */
    mode(vendorId: string, change: ModeChange): Promise<SimulationVendorView> {
        return Promise.resolve().then(() => {
            const vendor = this.registry.get(vendorId)
            const record = this.store.vendor(vendorId)
            record.mode = this.modeSetting(change, change.mode === "expired" && vendor.expireTokens(record.state))
            return this.changed(vendorId, `/_sim/mode/${vendorId}`, change)
        })
    }

    private modeSetting(change: ModeChange, refreshable: boolean): SimulationModeSetting {
        if (change.mode === "normal" || refreshable) return NORMAL_MODE
        const remaining = change.mode === "expired" ? null : (change.times ?? null)
        return { mode: change.mode, errorKind: change.errorKind ?? "before", remaining }
    }

    /** Sets how fast retries run. */
    retrySpeed(vendorId: string, speed: SimulationRetrySpeed): Promise<SimulationVendorView> {
        return Promise.resolve().then(() => {
            this.store.vendor(vendorId).retrySpeed = speed
            return this.changed(vendorId, `/_sim/retry-speed/${vendorId}`, { speed })
        })
    }

    /** Back to the sample data: one vendor, or everything and the clock. Queued work and the log of it are dropped; the line of the reset itself stays. */
    reset(vendorId?: string): Promise<Done> {
        return Promise.resolve().then((): Done => {
            this.store.reset(vendorId)
            this.clock.drop(vendorId)
            if (vendorId === undefined) this.clock.reset()
            this.log.clear(vendorId)
            this.log.control(vendorId ?? "", "POST", "/_sim/reset", { vendor: vendorId })
            return { status: "ok" }
        })
    }

    /** The simulated time. */
    time(): Promise<ClockView> {
        return Promise.resolve(this.timeNow())
    }

    /** Moves the clock forward, running what becomes due, or back to the real time. */
    async move(move: ClockMove): Promise<ClockView> {
        if ((move.reset === true) === (move.forwardMs !== undefined))
            throw simulationInputError('Send either {"forwardMs": …} or {"reset": true}.')
        if (move.forwardMs === undefined) this.clock.reset()
        else await this.clock.forward(move.forwardMs)
        this.log.control("", "POST", "/_sim/clock", move)
        return this.timeNow()
    }

    private timeNow(): ClockView {
        return { now: this.clock.now().toISOString(), offsetMs: this.clock.offsetMs() }
    }

    private changed(vendorId: string, target: string, input: object): Promise<SimulationVendorView> {
        this.store.touch()
        this.log.control(vendorId, "PUT", target, input)
        return this.view.vendor(vendorId)
    }
}
