import { Injectable, type OnApplicationShutdown } from "@nestjs/common"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { isRecord } from "@modules/platform/primitives"
import { InjectTimer, type CancelTimer, type Timer } from "@modules/platform/retry"
import { SEED_PROFILES } from "./profile.policy"
import { InjectSimulationOptions } from "./simulation.decorators"
import { SimulationLogEvent } from "./simulation.log-events"
import type { SimulationVendor } from "./simulation.contracts"
import type { StoreDocument, VendorRecord } from "./simulation-runtime.contracts"
import type { SimulationOptions } from "./simulation.options"
import { StateFile } from "./state-file.adapter"
import { VendorRegistryService } from "./vendor-registry.service"
import { VendorSeedService } from "./vendor-seed.service"

const isRecordOfVendor = (value: unknown): value is VendorRecord =>
    isRecord(value) &&
    isRecord(value.settings) &&
    isRecord(value.settings.values) &&
    isRecord(value.mode) &&
    isRecord(value.sequences) &&
    Array.isArray(value.deliveries) &&
    "state" in value

const isDocument = (value: unknown): value is StoreDocument =>
    isRecord(value) &&
    value.version === 1 &&
    Array.isArray(value.profiles) &&
    value.profiles.length > 0 &&
    isRecord(value.vendors) &&
    Object.values(value.vendors).every(isRecordOfVendor)

@Injectable()
/** The whole state of the simulator, in memory; a change is written after a short pause and at shutdown. */
export class SimulationStoreService implements OnApplicationShutdown {
    private readonly document: StoreDocument
    private pending: CancelTimer | null = null
    private writing: Promise<void> = Promise.resolve()

    constructor(
        @InjectSimulationOptions() private readonly options: SimulationOptions,
        @InjectTimer() private readonly timer: Timer,
        @InjectLogger() private readonly logger: Logger,
        private readonly file: StateFile,
        private readonly registry: VendorRegistryService,
        private readonly seed: VendorSeedService,
    ) {
        this.document = this.load()
        for (const vendor of registry.all()) {
            const saved = this.document.vendors[vendor.id]
            if (saved) seed.complete(vendor, saved)
            else this.document.vendors[vendor.id] = seed.fresh(vendor)
        }
        this.touch()
    }

    /** The record of one vendor, changed in place; `touch` after a change. */
    vendor(id: string): VendorRecord {
        this.registry.get(id)
        const record = this.document.vendors[id]
        return record ?? this.reseed(this.registry.get(id))
    }

    /** The profiles, changed in place. */
    profiles(): StoreDocument["profiles"] {
        return this.document.profiles
    }

    /** Back to the sample data; the app settings stay. Without an id every vendor and the profiles. */
    reset(id?: string): void {
        if (id === undefined) this.document.profiles = [...SEED_PROFILES]
        const vendors = id === undefined ? this.registry.all() : [this.registry.get(id)]
        for (const vendor of vendors) this.reseed(vendor)
        this.touch()
    }

    /** Asks for a save soon. */
    touch(): void {
        if (this.options.dataDir === null || this.pending !== null) return
        this.pending = this.timer.schedule(() => {
            void this.flush()
        }, this.options.saveDelayMs)
    }

    /** Writes now. */
    async flush(): Promise<void> {
        this.pending?.()
        this.pending = null
        const folder = this.options.dataDir
        if (folder === null) return
        this.writing = this.writing.then(async () => {
            try {
                await this.file.write(folder, JSON.stringify(this.document))
            } catch (error) {
                this.logger.error(SimulationLogEvent.StateUnsaved, error)
            }
        })
        await this.writing
    }

    /** Writes the state before the process stops, so the pause of `touch` loses nothing. */
    async onApplicationShutdown(): Promise<void> {
        await this.flush()
    }

    private reseed(vendor: SimulationVendor): VendorRecord {
        const record = this.seed.fresh(vendor, this.document.vendors[vendor.id]?.settings)
        this.document.vendors[vendor.id] = record
        return record
    }

    private load(): StoreDocument {
        const found: ReturnType<StateFile["read"]> =
            this.options.dataDir === null ? { kind: "missing" } : this.file.read(this.options.dataDir)
        if (found.kind === "read" && isDocument(found.value)) return this.settled(found.value)
        if (found.kind !== "missing")
            this.logger.warn(SimulationLogEvent.StateCorrupted, { folder: this.options.dataDir })
        return { version: 1, profiles: [...SEED_PROFILES], vendors: {} }
    }

    /** Queued work is not saved, so a delivery that was waiting when the process stopped has failed. */
    private settled(document: StoreDocument): StoreDocument {
        for (const record of Object.values(document.vendors)) {
            for (const delivery of record.deliveries) {
                if (delivery.state === "delivered") continue
                delivery.state = "failed"
                delivery.nextAttemptAt = null
            }
        }
        return document
    }
}
