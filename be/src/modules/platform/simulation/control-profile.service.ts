import { Injectable } from "@nestjs/common"
import { InjectSimActivity, type SimActivityService } from "@modules/platform/sim-activity"
import { ownerFrames } from "./activity-frame.policy"
import type { ControlCaller } from "./control-access.contracts"
import { ControlAccessService } from "./control-access.service"
import { SimulationError, SimulationErrorCode } from "./errors/simulation.error"
import { simulationInputError } from "./simulation-input.mapper"
import { newProfile, PROFILES_PER_PERSON_MAX, withInput } from "./profile.policy"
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
        private readonly access: ControlAccessService,
    ) {}

    /** The people the caller may play: everybody's, and their own. */
    list(caller: ControlCaller): Promise<ReadonlyArray<SimulationProfile>> {
        return Promise.resolve(
            this.store.profiles().filter((each) => each.ownerId === undefined || this.access.isHeldBy(each, caller)),
        )
    }

    /** Adds one. */
    create(input: ProfileInput, caller: ControlCaller): Promise<SimulationProfile> {
        return Promise.resolve().then(() => {
            const profiles = this.store.profiles()
            const mark = this.access.ownerMark(caller)
            const own = profiles.filter((each) => mark.ownerId !== undefined && each.ownerId === mark.ownerId)
            if (own.length >= PROFILES_PER_PERSON_MAX)
                throw simulationInputError(
                    `You already have ${PROFILES_PER_PERSON_MAX} people of your own, the most there may be: delete one first.`,
                )
            const profile = { ...newProfile(`p-${this.hex.of(12)}`, profiles.length + 1, input), ...mark }
            profiles.push(profile)
            this.changed(profile)
            return profile
        })
    }

    /** Changes the given fields of one. */
    update(id: string, input: ProfileInput, caller: ControlCaller): Promise<SimulationProfile> {
        return Promise.resolve().then(() => {
            const profiles = this.store.profiles()
            const current = this.held(id, caller)
            const changed = withInput(current, input)
            profiles[profiles.indexOf(current)] = changed
            this.changed(changed)
            return changed
        })
    }

    /** Removes one. */
    remove(id: string, caller: ControlCaller): Promise<Done> {
        return Promise.resolve().then((): Done => {
            const profiles = this.store.profiles()
            const current = this.held(id, caller)
            if (profiles.length === 1) throw simulationInputError("At least one profile must remain.")
            profiles.splice(profiles.indexOf(current), 1)
            this.changed(current)
            return { status: "ok" }
        })
    }

    /** The one the caller may change; everybody's people are the operators', and another person's are not told of. */
    private held(id: string, caller: ControlCaller): SimulationProfile {
        const found = this.store.profiles().find((profile) => profile.id === id)
        if (found === undefined || (found.ownerId !== undefined && !this.access.isHeldBy(found, caller)))
            throw notFound(id)
        if (!this.access.isHeldBy(found, caller))
            throw new SimulationError({
                code: SimulationErrorCode.Forbidden,
                params: { message: "Everybody here plays this person: add one of your own to change." },
            })
        return found
    }

    /** Tells those who see the person: everybody, or who looks at a shop of the account they belong to. */
    private changed({ ownerId }: SimulationProfile): void {
        this.store.touch()
        for (const frame of ownerFrames(this.store.shops(), ownerId)) this.activity.publish(frame)
    }
}
