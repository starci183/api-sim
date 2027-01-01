import type { ControlCaller, ControlProfileService } from "@modules/platform/simulation"

type ProfileInput = Parameters<ControlProfileService["create"]>[0]
/** What the operation takes. */
export interface CreateProfileRequest {
    /** The fields the caller gave for the new profile; the rest are made up. */
    readonly input: ProfileInput
    /** Who asks. */
    readonly caller: ControlCaller
}
