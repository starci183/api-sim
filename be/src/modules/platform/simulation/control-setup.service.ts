import { simulationInputError } from "./simulation-input.mapper"
import { Injectable } from "@nestjs/common"
import { clockOwner, personalWork, shopOfConnection } from "./connection.policy"
import { NORMAL_MODE } from "./mode.policy"
import { appChange, checkedValues } from "./setting-values.policy"
import { SimulatedClockService } from "./simulated-clock.service"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import type {
    SimulationErrorKind,
    SimulationMode,
    SimulationModeSetting,
    SimulationRetrySpeed,
    SimulationVendorView,
} from "./simulation-view.contracts"
import { ControlViewService } from "./control-view.service"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import type { ClockView, ConnectionChoice, Done, ResetChoice } from "./simulation-runtime.contracts"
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

    /** Sets the webhook address (empty clears it) and settings of one connection; a refused address or key changes nothing. */
    async app(vendorId: string, input: unknown, choice: ConnectionChoice = {}): Promise<SimulationVendorView> {
        const vendor = this.registry.get(vendorId)
        const connection = this.store.connection(vendorId, choice)
        const change = appChange(input)
        const values = checkedValues(vendor.settings, change.values)
        const url = change.webhookUrl?.trim()
        if (url && !vendor.webhook) throw simulationInputError(`${vendor.title} sends no webhooks here.`)
        if (url) {
            const allowed = await this.address.check(url)
            if (!allowed.ok) throw simulationInputError(allowed.sentence)
        }
        this.refuseTaken(vendor, connection, values)
        const record = this.store.vendor(vendorId, connection)
        record.settings = {
            webhookUrl: url ?? record.settings.webhookUrl,
            values: { ...record.settings.values, ...values },
        }
        return this.changed(vendorId, connection, `/_sim/app/${vendorId}`, change, choice)
    }

    /** The keys in a call say whose it is, so two shops cannot hold the same one. */
    private refuseTaken(vendor: SimulationVendor, connection: string, values: Readonly<Record<string, string>>): void {
        const others = this.store.connections(vendor.id).filter((key) => key !== connection)
        for (const { key } of vendor.settings.filter((field) => field.identity === true)) {
            const value = values[key]
            const isTaken = others.some((other) => this.store.vendor(vendor.id, other).settings.values[key] === value)
            if (value !== undefined && value !== "" && isTaken)
                throw simulationInputError(`Another shop already has this "${key}". Each shop needs its own.`)
        }
    }

    /**
     * Sets the mode. `expired` also breaks the tokens in use: a vendor whose app can refresh them is back to `normal`
     * at once and its handlers alone refuse the old ones; one without refresh stays expired until changed.
     */
    mode(vendorId: string, change: ModeChange, choice: ConnectionChoice = {}): Promise<SimulationVendorView> {
        return Promise.resolve().then(() => {
            const vendor = this.registry.get(vendorId)
            const connection = this.store.connection(vendorId, choice)
            const record = this.store.vendor(vendorId, connection)
            record.mode = this.modeSetting(change, change.mode === "expired" && vendor.expireTokens(record.state))
            return this.changed(vendorId, connection, `/_sim/mode/${vendorId}`, change, choice)
        })
    }

    private modeSetting(change: ModeChange, refreshable: boolean): SimulationModeSetting {
        if (change.mode === "normal" || refreshable) return NORMAL_MODE
        const remaining = change.mode === "expired" ? null : (change.times ?? null)
        return { mode: change.mode, errorKind: change.errorKind ?? "before", remaining }
    }

    /** Sets how fast retries run. */
    retrySpeed(
        vendorId: string,
        speed: SimulationRetrySpeed,
        choice: ConnectionChoice = {},
    ): Promise<SimulationVendorView> {
        return Promise.resolve().then(() => {
            const connection = this.store.connection(vendorId, choice)
            this.store.vendor(vendorId, connection).retrySpeed = speed
            return this.changed(vendorId, connection, `/_sim/retry-speed/${vendorId}`, { speed }, choice)
        })
    }

    /**
     * Back to the loaded world, or to the sample data: one vendor (of the first shop when none is named), one shop, or
     * everything and the clock. Queued work and the log of it are dropped; the line of the reset itself stays.
     */
    reset(asked: ResetChoice = {}): Promise<Done> {
        return Promise.resolve().then((): Done => {
            const choice = this.settledReset(asked)
            this.dropWork(choice)
            this.store.reset(choice)
            if (choice.shop === undefined) this.clock.reset()
            this.log.clear(choice)
            this.log.control(choice.vendor ?? "", "POST", "/_sim/reset", asked, choice.shop)
            return { status: "ok" }
        })
    }

    private settledReset({ vendor, shop }: ResetChoice): ResetChoice {
        return {
            ...(vendor === undefined ? {} : { vendor: this.registry.get(vendor).id }),
            ...(vendor === undefined && shop === undefined ? {} : { shop: this.store.shop(shop).id }),
        }
    }

    /** Drops what waits on the simulated clock for the connections a reset is about. */
    private dropWork({ vendor, shop }: ResetChoice): void {
        if (shop === undefined) {
            this.clock.dropOthers(personalWork(this.registry.all(), this.store.personalShops()))
            return
        }
        const ids = vendor === undefined ? this.registry.all().map(({ id }) => id) : [vendor]
        for (const id of ids)
            for (const key of this.store.connections(id))
                if (shopOfConnection(key) === shop) this.clock.drop(clockOwner(id, key))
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

    private changed(
        vendorId: string,
        connection: string,
        target: string,
        input: object,
        choice: ConnectionChoice,
    ): Promise<SimulationVendorView> {
        this.store.touch()
        this.log.control(vendorId, "PUT", target, input, shopOfConnection(connection))
        return this.view.vendor(vendorId, choice)
    }
}
