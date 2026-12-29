import { Injectable } from "@nestjs/common"
import { InjectClock, type Clock } from "@modules/platform/clock"
import { isRecord } from "@modules/platform/primitives"
import { NORMAL_MODE } from "./mode.policy"
import { RandomHexService } from "./random-hex.service"
import type { SimulationVendor } from "./simulation.contracts"
import type { VendorRecord } from "./simulation-runtime.contracts"

@Injectable()
/** The record a vendor starts from: its sample data, its first settings and the normal mode. */
export class VendorSeedService {
    constructor(
        @InjectClock() private readonly clock: Clock,
        private readonly hex: RandomHexService,
    ) {}

    /** A fresh record; settings of `kept` survive, and a field it does not have yet gets its first value. */
    fresh(vendor: SimulationVendor, kept?: VendorRecord["settings"]): VendorRecord {
        const values: Record<string, string> = {}
        for (const field of vendor.settings) {
            const initial =
                typeof field.initial === "string"
                    ? field.initial
                    : `${field.initial.prefix}${this.hex.of(field.initial.hex)}`
            values[field.key] = kept?.values[field.key] ?? initial
        }
        return {
            state: vendor.seed(this.clock.now()),
            settings: { webhookUrl: kept?.webhookUrl ?? "", values },
            mode: NORMAL_MODE,
            retrySpeed: "real",
            sequences: {},
            deliveries: [],
        }
    }

    /** Gives a record that was saved by an older version the parts of the sample data it does not have yet; what it has stays. */
    complete(vendor: SimulationVendor, record: VendorRecord): void {
        const sample = vendor.seed(this.clock.now())
        if (isRecord(sample) && isRecord(record.state)) record.state = { ...sample, ...record.state }
    }
}
