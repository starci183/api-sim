import { Injectable } from "@nestjs/common"
import { InjectSimActivity, type SimActivityService } from "@modules/platform/sim-activity"
import { SimulationError, SimulationErrorCode } from "./errors/simulation.error"
import { simulationInputError } from "./simulation-input.mapper"
import { newProfile, withInput } from "./profile.policy"
import { RandomHexService } from "./random-hex.service"
import type { SimulationProfile } from "@modules/platform/simulation-vendor"
import { SimulationStoreService } from "./simulation-store.service"
import type { Done, ProfileInput } from "./simulation-runtime.contracts"

const notFound = (id: string): SimulationError =>
    new SimulationError({ code: SimulationErrorCode.NotFound, params: { message: `No profile "${id}".` } })

@Injectable()
/** The made-up people of the simulator; at least one stays. */
export class ControlProfileService {
    constructor(
        private readonly store: SimulationStoreService,
        private readonly hex: RandomHexService,
        @InjectSimActivity() private readonly activity: SimActivityService,
    ) {}

    /** Every profile. */
    list(): Promise<ReadonlyArray<SimulationProfile>> {
        return Promise.resolve(this.store.profiles())
    }

    /** Adds one. */
    create(input: ProfileInput): Promise<SimulationProfile> {
        return Promise.resolve().then(() => {
            const profiles = this.store.profiles()
            const profile = newProfile(`p-${this.hex.of(12)}`, profiles.length + 1, input)
            profiles.push(profile)
            this.changed()
            return profile
        })
    }

    /** Changes the given fields of one. */
    update(id: string, input: ProfileInput): Promise<SimulationProfile> {
        return Promise.resolve().then(() => {
            const profiles = this.store.profiles()
            const index = profiles.findIndex((profile) => profile.id === id)
            const current = profiles[index]
            if (!current) throw notFound(id)
            const changed = withInput(current, input)
            profiles[index] = changed
            this.changed()
            return changed
        })
    }

    /** Removes one. */
    remove(id: string): Promise<Done> {
        return Promise.resolve().then((): Done => {
            const profiles = this.store.profiles()
            const index = profiles.findIndex((profile) => profile.id === id)
            if (index < 0) throw notFound(id)
            if (profiles.length === 1) throw simulationInputError("At least one profile must remain.")
            profiles.splice(index, 1)
            this.changed()
            return { status: "ok" }
        })
    }

    /** Every shop sees the same people. */
    private changed(): void {
        this.store.touch()
        this.activity.publish({ type: "shops", vendor: "", shop: "" })
    }
}
