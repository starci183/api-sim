import { Injectable } from "@nestjs/common"
import { InjectClock, type Clock } from "@modules/platform/clock"
import { isRecord, numberFrom } from "@modules/platform/primitives"
import { NORMAL_MODE } from "./mode.policy"
import { RandomHexService } from "./random-hex.service"
import type {
    SimulationOpening,
    SimulationRandomValue,
    SimulationSettingField,
    SimulationVendor,
} from "@modules/platform/simulation-vendor"
import { SAMPLE_SHOP_ID } from "./shop.policy"
import type { VendorRecord } from "./simulation-runtime.contracts"

const RANDOM_HEX = 32

@Injectable()
/** The record a connection starts from: the data of its shop, its first settings and the normal mode. */
export class VendorSeedService {
    constructor(
        @InjectClock() private readonly clock: Clock,
        private readonly hex: RandomHexService,
    ) {}

    /**
     * A fresh record. Of `kept`, the record before it, the settings survive and the tokens given to the app, so an app
     * that is connected stays connected; a field it does not have yet gets its first value.
     */
    fresh(vendor: SimulationVendor, opening: SimulationOpening, kept?: VendorRecord): VendorRecord {
        const values = Object.fromEntries(
            vendor.settings.map((field) => [
                field.key,
                kept?.settings.values[field.key] ?? this.first(field, opening.shop.id),
            ]),
        )
        const state = vendor.seed(this.clock.now(), opening)
        vendor.dress?.(state, opening.shop, opening.place)
        if (kept) vendor.keep?.(kept.state, state)
        return {
            state,
            settings: { webhookUrl: kept?.settings.webhookUrl ?? "", values },
            mode: NORMAL_MODE,
            retrySpeed: "real",
            sequences: {},
            deliveries: [],
        }
    }

    /** Gives a record that was saved by an older version the parts of the first data it does not have yet; what it has stays. */
    complete(vendor: SimulationVendor, opening: SimulationOpening, record: VendorRecord): void {
        const first = vendor.seed(this.clock.now(), opening)
        if (isRecord(first) && isRecord(record.state)) Object.assign(record.state, { ...first, ...record.state })
    }

    private first(field: SimulationSettingField, shopId: string): string {
        const { initial, initialElsewhere } = field
        if (shopId !== SAMPLE_SHOP_ID && initialElsewhere) {
            const { prefix, digits, tail } = initialElsewhere
            return `${prefix}${numberFrom(digits, this.hex.of(RANDOM_HEX))}${tail ? this.random(tail) : ""}`
        }
        return typeof initial === "string" ? initial : this.random(initial)
    }

    private random({ prefix, hex }: SimulationRandomValue): string {
        return `${prefix}${this.hex.of(hex)}`
    }
}
